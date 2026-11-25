/**
 * API-only verification. Uses a real short-lived development Clerk session,
 * never an auth bypass. Does not send emails or change the source website.
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { clerkClient } from "@clerk/express";
import { db, pool, adminAccessTable, inboxTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetSiteResponse } from "@workspace/api-zod";
import seed from "../data/site-seed.json";

const origin = "http://localhost:80";
const passed: string[] = [];
const skipped: string[] = [];
let sessionId: string | undefined;
let recordId: string | undefined;
let inboxId: string | undefined;
let token: string | undefined;
async function api(path: string, options: RequestInit = {}, authenticated = true) {
  return fetch(`${origin}/api${path}`, {
    ...options,
    headers: {
      ...(authenticated && token ? { Authorization: `Bearer ${token}` } : {}),
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
}
async function main() {
  const site = GetSiteResponse.parse(await (await api("/site", {}, false)).json());
  assert.equal(site.records.filter((r) => r.kind === "leadership").length, 40);
  assert.equal(site.records.filter((r) => r.kind === "sections").length, 3);
  for (const original of seed.records) {
    const copied = site.records.find((r) => r.id === original.id);
    assert(copied, `Missing original content ${original.id}`);
    for (const field of ["title", "subtitle", "description", "details"] as const) {
      assert.deepEqual(copied[field], original[field], `Source text differs: ${original.id}/${field}`);
    }
    assert.equal(copied.media.length, original.media.length);
  }
  passed.push("All 74 source records preserve English and Bangla content; all 40 leaders and 3 section cards are available");
  for (const path of ["/admin/site", "/admin/inbox", "/admin/summary"]) {
    assert.equal((await api(path, {}, false)).status, 401);
  }
  assert.equal((await api("/storage/uploads/request-url", {
    method: "POST", body: JSON.stringify({ name: "test.png", size: 100, contentType: "image/png" }),
  }, false)).status, 401);
  passed.push("Anonymous callers cannot read administration or request upload URLs");
  for (const path of ["/contact", "/applications"]) {
    assert.equal((await api(path, { method: "POST", body: JSON.stringify({ name: "" }) }, false)).status, 400);
  }
  passed.push("Both public forms reject invalid submissions");
  const [admin] = await db.select().from(adminAccessTable);
  assert(admin, "Connected account has not been authorized");
  const existing = await clerkClient.users.getUserList({ emailAddress: [admin.email] });
  const user = existing.data[0] || await clerkClient.users.createUser({
    emailAddress: [admin.email], skipPasswordRequirement: true,
  });
  const session = await clerkClient.sessions.createSession({ userId: user.id });
  sessionId = session.id;
  token = (await clerkClient.sessions.getToken(session.id, undefined, 300)).jwt;
  assert.equal((await api("/admin/site")).status, 200);
  const state = await (await api("/admin/session")).json() as { isAdmin: boolean };
  assert.equal(state.isAdmin, true);
  passed.push("Real development Clerk session can access Admin using the connected verified account");
  const draft = {
    kind: "activities", title: { en: "API verification draft", bn: "" },
    description: { en: "", bn: "" }, details: { en: "", bn: "" },
    subtitle: { en: "", bn: "" }, published: false, sortOrder: 999, media: [],
  };
  const createdResponse = await api("/admin/records", { method: "POST", body: JSON.stringify(draft) });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json() as { id: string };
  recordId = created.id;
  const publicDuringDraft = GetSiteResponse.parse(await (await api("/site", {}, false)).json());
  assert(!publicDuringDraft.records.some((r) => r.id === recordId));
  assert.equal((await api(`/admin/records/${recordId}`, {
    method: "PUT", body: JSON.stringify({ ...draft, title: { en: "Updated verification draft", bn: "" } }),
  })).status, 200);
  const edited = GetSiteResponse.parse(await (await api("/admin/site")).json()).records.find((r) => r.id === recordId);
  assert.equal(edited?.title.en, "Updated verification draft");
  assert.equal((await api(`/admin/records/${recordId}`, { method: "DELETE" })).status, 204);
  recordId = undefined;
  passed.push("Admin create/edit/delete persists content; drafts stay hidden from public content");
  inboxId = randomUUID();
  await db.insert(inboxTable).values({
    id: inboxId, type: "contact", emailStatus: "failed",
    data: { name: "API verification", email: "verification@example.invalid", phone: "", subject: "Internal test", message: "Internal API verification; no email was sent." },
  });
  const inboxResponse = await api("/admin/inbox");
  assert.equal(inboxResponse.status, 200);
  const inbox = await inboxResponse.json() as { id: string; status: string }[];
  assert(inbox.some((entry) => entry.id === inboxId));
  assert.equal((await api(`/admin/inbox/${inboxId}`, { method: "PATCH", body: JSON.stringify({ status: "archived" }) })).status, 200);
  passed.push("Saved submissions appear in Admin inbox and can be archived");
  await db.delete(inboxTable).where(eq(inboxTable.id, inboxId));
  inboxId = undefined;
  const summary = await (await api("/admin/summary")).json() as { storageReady: boolean };
  const uploadRequest = await api("/storage/uploads/request-url", {
    method: "POST", body: JSON.stringify({ name: "verification.png", size: 68, contentType: "image/png" }),
  });
  if (!summary.storageReady) {
    assert.equal(uploadRequest.status, 503);
    skipped.push("Persistent image upload and public Scout Section rendering: App Storage provisioning is unavailable");
    passed.push("Unavailable storage gives an explicit error instead of claiming an image was saved");
  } else {
    assert.equal(uploadRequest.status, 200);
    // Full real-image upload check lives here so it can be rerun after storage
    // becomes available, without changing the auth or upload implementation.
    const upload = await uploadRequest.json() as { uploadURL: string; objectPath: string };
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
    // Request again with the exact byte size to keep metadata checks meaningful.
    const exactResponse = await api("/storage/uploads/request-url", {
      method: "POST", body: JSON.stringify({ name: "verification.png", size: png.length, contentType: "image/png" }),
    });
    assert.equal(exactResponse.status, 200);
    const exact = await exactResponse.json() as typeof upload;
    assert.equal((await fetch(exact.uploadURL, { method: "PUT", headers: { "Content-Type": "image/png" }, body: png })).ok, true);
    const completedResponse = await api("/storage/uploads/complete", {
      method: "POST", body: JSON.stringify({ objectPath: exact.objectPath }),
    });
    assert.equal(completedResponse.status, 200);
    const completed = await completedResponse.json() as { url: string };
    const card = site.records.find((r) => r.kind === "sections" && r.slug === "cub")!;
    try {
      assert.equal((await api(`/admin/records/${card.id}`, {
        method: "PUT", body: JSON.stringify({ ...card, media: [{ url: completed.url, type: "image", title: card.title, description: { en: "", bn: "" } }] }),
      })).status, 200);
      const refreshed = GetSiteResponse.parse(await (await api("/site", {}, false)).json());
      const savedCard = refreshed.records.find((r) => r.id === card.id)!;
      assert.equal(savedCard.media[0]?.url, completed.url);
      const publicImage = await fetch(`${origin}${savedCard.media[0]!.url}`);
      assert.equal(publicImage.status, 200);
      assert.match(publicImage.headers.get("content-type") || "", /image\/png/);
      assert(Buffer.from(await publicImage.arrayBuffer()).equals(png));
      passed.push("Real Admin image upload saves a durable section image and public site serves identical image bytes after refetch");
    } finally {
      await api(`/admin/records/${card.id}`, { method: "PUT", body: JSON.stringify(card) });
    }
  }
  console.log(JSON.stringify({ passed, skipped, sentTestEmails: false }, null, 2));
}

try {
  await main();
} finally {
  if (recordId) await api(`/admin/records/${recordId}`, { method: "DELETE" });
  if (inboxId) await db.delete(inboxTable).where(eq(inboxTable.id, inboxId));
  if (sessionId) await clerkClient.sessions.revokeSession(sessionId);
  await pool.end();
}
