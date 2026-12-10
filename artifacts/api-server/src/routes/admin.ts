import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import { db, contentRecordsTable, siteSettingsTable, inboxTable, uploadsTable } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";
import {
  GetAdminSessionResponse, GetAdminSiteResponse, GetAdminSummaryResponse,
  UpdateSettingsBody, UpdateSettingsResponse, CreateRecordBody, CreateRecordResponse,
  UpdateRecordParams, UpdateRecordBody, UpdateRecordResponse,
  DeleteRecordParams, GetInboxResponse, UpdateInboxEntryParams,
  UpdateInboxEntryBody, UpdateInboxEntryResponse, RetryInboxEmailParams, RetryInboxEmailResponse,
  ReorderRecordsBody, ReorderRecordsResponse,
} from "@workspace/api-zod";
import { requireAdmin, getAdminState } from "../lib/admin";
import { createAdminCodeSession, isAdminCodeSet, isCodeRateLimited, recordCodeAttempt, setAdminCode, verifyAdminCode } from "../lib/adminCode";
import { isStableAssetUrl, loadSite } from "../lib/content";
import { deliverInboxEmail } from "../lib/email";

const router: IRouter = Router();
router.get("/admin/session", async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  res.json(GetAdminSessionResponse.parse(await getAdminState(req)));
});

router.get("/admin/code-status", async (_req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  res.json({ codeSet: await isAdminCodeSet() });
});

router.post("/admin/code-session", async (req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  const key = req.ip ?? "unknown";
  if (isCodeRateLimited(key)) {
    res.status(429).json({ error: "Too many attempts. Please try again later." });
    return;
  }
  const code = typeof req.body?.code === "string" ? req.body.code : "";
  if (code.length < 4) {
    recordCodeAttempt(key, false);
    res.status(400).json({ error: "Enter an access code of at least 4 characters." });
    return;
  }
  if (!(await isAdminCodeSet())) {
    await setAdminCode(code);
    const token = await createAdminCodeSession();
    recordCodeAttempt(key, true);
    res.json({ token, codeSet: true });
    return;
  }
  if (!(await verifyAdminCode(code))) {
    recordCodeAttempt(key, false);
    res.status(401).json({ error: "Incorrect access code. Try again." });
    return;
  }
  const token = await createAdminCodeSession();
  recordCodeAttempt(key, true);
  res.json({ token, codeSet: true });
});

router.use("/admin", requireAdmin, (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
router.post("/admin/code-change", async (req, res): Promise<void> => {
  const currentCode = typeof req.body?.currentCode === "string" ? req.body.currentCode : "";
  const newCode = typeof req.body?.newCode === "string" ? req.body.newCode : "";
  if (newCode.length < 4) {
    res.status(400).json({ error: "Choose a new access code of at least 4 characters." });
    return;
  }
  if (newCode === currentCode) {
    res.status(400).json({ error: "Choose a different access code." });
    return;
  }
  if ((await isAdminCodeSet()) && !(await verifyAdminCode(currentCode))) {
    res.status(401).json({ error: "Your current access code is incorrect." });
    return;
  }
  await setAdminCode(newCode);
  res.json({ ok: true });
});

router.get("/admin/site", async (_req, res): Promise<void> => {
  res.json(GetAdminSiteResponse.parse(await loadSite(true)));
});
router.get("/admin/summary", async (_req, res): Promise<void> => {
  const records = await db.select({ published: contentRecordsTable.published }).from(contentRecordsTable);
  const inbox = await db.select({ status: inboxTable.status, emailStatus: inboxTable.emailStatus }).from(inboxTable);
  res.json(GetAdminSummaryResponse.parse({
    records: records.length, published: records.filter((r) => r.published).length,
    submissions: inbox.length, unread: inbox.filter((r) => r.status === "unread").length,
    failedEmails: inbox.filter((r) => ["failed", "uncertain"].includes(r.emailStatus)).length,
    storageReady: Boolean(process.env.PRIVATE_OBJECT_DIR),
  }));
});

router.put("/admin/settings", async (req, res): Promise<void> => {
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid site settings.", details: parsed.error.flatten() });
    return;
  }
  if (!isStableAssetUrl(parsed.data.logo) || !isStableAssetUrl(parsed.data.heroImage)
    || parsed.data.navigation.some((nav) => !/^\/[a-zA-Z0-9_/-]*$/.test(nav.path))) {
    res.status(400).json({ error: "Use stable image URLs and local navigation paths." });
    return;
  }
  await db.insert(siteSettingsTable).values({ id: "main", data: parsed.data })
    .onConflictDoUpdate({ target: siteSettingsTable.id, set: { data: parsed.data } });
  res.json(UpdateSettingsResponse.parse(parsed.data));
});

function isValidSourceUrl(url?: string) {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function validateMedia(data: { media: { url: string; type: string }[]; sourceUrl?: string }) {
  if (!isValidSourceUrl(data.sourceUrl)) return "Source link must be a valid http:// or https:// URL.";
  for (const item of data.media) {
    if (!isStableAssetUrl(item.url) || !item.url) return "Media must use a persistent image URL.";
    if (item.url.startsWith("/api/storage/objects/")) {
      const objectPath = item.url.slice("/api/storage".length);
      const [stored] = await db.select().from(uploadsTable)
        .where(and(eq(uploadsTable.objectPath, objectPath), eq(uploadsTable.complete, true)));
      if (!stored) return "Finish uploading the image before saving this record.";
    }
  }
  return null;
}
router.post("/admin/reorder", async (req, res): Promise<void> => {
  const parsed = ReorderRecordsBody.safeParse(req.body);
  if (!parsed.success || new Set(parsed.data.recordIds).size !== parsed.data.recordIds.length) {
    res.status(400).json({ error: "Provide one complete record list with no duplicate items." });
    return;
  }
  const { kind, recordIds } = parsed.data;
  const saved = await db.transaction(async (tx) => {
    // Lock the complete kind and save all positions together. Never overwrite
    // media, publication state or other content with a stale browser snapshot.
    const rows = await tx.select().from(contentRecordsTable)
      .where(eq(contentRecordsTable.kind, kind)).for("update");
    const current = new Map(rows.map((row) => [row.id, row]));
    if (rows.length !== recordIds.length || recordIds.some((id) => !current.has(id))) return false;
    for (const [sortOrder, id] of recordIds.entries()) {
      const row = current.get(id)!;
      await tx.update(contentRecordsTable)
        .set({ sortOrder, data: { ...row.data, sortOrder } })
        .where(eq(contentRecordsTable.id, id));
    }
    return true;
  });
  if (!saved) {
    res.status(409).json({ error: "This list changed. Reload it and try moving the item again." });
    return;
  }
  res.json(ReorderRecordsResponse.parse(await loadSite(true)));
});
router.post("/admin/records", async (req, res): Promise<void> => {
  const parsed = CreateRecordBody.safeParse(req.body);
  if (!parsed.success || !parsed.data.title.en.trim()) {
    res.status(400).json({ error: "Please provide a title and valid content fields." });
    return;
  }
  const mediaError = await validateMedia(parsed.data);
  if (mediaError) {
    res.status(400).json({ error: mediaError });
    return;
  }
  const [row] = await db.insert(contentRecordsTable).values({
    id: randomUUID(), kind: parsed.data.kind, data: parsed.data,
    published: parsed.data.published, sortOrder: parsed.data.sortOrder,
  }).returning();
  res.status(201).json(CreateRecordResponse.parse({ ...row.data, id: row.id, createdAt: row.createdAt.toISOString() }));
});
router.put("/admin/records/:id", async (req, res): Promise<void> => {
  const params = UpdateRecordParams.safeParse(req.params);
  const parsed = UpdateRecordBody.safeParse(req.body);
  if (!params.success || !parsed.success || !parsed.data.title.en.trim()) {
    res.status(400).json({ error: "Please provide a title and valid content fields." });
    return;
  }
  const mediaError = await validateMedia(parsed.data);
  if (mediaError) {
    res.status(400).json({ error: mediaError });
    return;
  }
  const [row] = await db.update(contentRecordsTable).set({
    kind: parsed.data.kind, data: parsed.data,
    published: parsed.data.published, sortOrder: parsed.data.sortOrder,
  }).where(eq(contentRecordsTable.id, params.data.id)).returning();
  if (!row) {
    res.status(404).json({ error: "Content not found." });
    return;
  }
  res.json(UpdateRecordResponse.parse({ ...row.data, id: row.id, createdAt: row.createdAt.toISOString() }));
});
router.delete("/admin/records/:id", async (req, res): Promise<void> => {
  const params = DeleteRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid content identifier." });
    return;
  }
  const [row] = await db.delete(contentRecordsTable).where(eq(contentRecordsTable.id, params.data.id)).returning();
  if (!row) {
    res.status(404).json({ error: "Content not found." });
    return;
  }
  res.sendStatus(204);
});

function inboxResponse(row: typeof inboxTable.$inferSelect) {
  return { ...row.data, id: row.id, type: row.type, status: row.status, emailStatus: row.emailStatus, createdAt: row.createdAt.toISOString() };
}
router.get("/admin/inbox", async (_req, res): Promise<void> => {
  const rows = await db.select().from(inboxTable).orderBy(desc(inboxTable.createdAt));
  res.json(GetInboxResponse.parse(rows.map(inboxResponse)));
});
router.patch("/admin/inbox/:id", async (req, res): Promise<void> => {
  const params = UpdateInboxEntryParams.safeParse(req.params);
  const parsed = UpdateInboxEntryBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Invalid inbox status." });
    return;
  }
  const [row] = await db.update(inboxTable).set({ status: parsed.data.status })
    .where(eq(inboxTable.id, params.data.id)).returning();
  if (!row) {
    res.status(404).json({ error: "Submission not found." });
    return;
  }
  res.json(UpdateInboxEntryResponse.parse(inboxResponse(row)));
});
router.post("/admin/inbox/:id/retry-email", async (req, res): Promise<void> => {
  const params = RetryInboxEmailParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid submission identifier." });
    return;
  }
  const row = await deliverInboxEmail(params.data.id);
  if (!row) {
    res.status(404).json({ error: "Submission not found." });
    return;
  }
  res.json(RetryInboxEmailResponse.parse(inboxResponse(row)));
});
export default router;
