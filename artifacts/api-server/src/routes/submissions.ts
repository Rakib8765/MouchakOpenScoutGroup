import { randomUUID, createHash } from "node:crypto";
import { Router, type IRouter, type Request, type Response } from "express";
import { db, inboxTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  SubmitContactBody, SubmitContactResponse,
  SubmitApplicationBody, SubmitApplicationResponse,
} from "@workspace/api-zod";
import { deliverInboxEmail } from "../lib/email";

const router: IRouter = Router();
const attempts = new Map<string, { count: number; expires: number }>();

async function submit(type: "join" | "contact", req: Request, res: Response): Promise<void> {
  const schema = type === "join" ? SubmitApplicationBody : SubmitContactBody;
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check the form fields.", details: parsed.error.flatten() });
    return;
  }
  // Store only a short-lived keyed hash for rate limiting, never visitor IPs.
  const ipKey = createHash("sha256").update(req.ip || "unknown").digest("hex");
  const now = Date.now();
  for (const [key, value] of attempts) if (value.expires < now) attempts.delete(key);
  const attempt = attempts.get(ipKey) || { count: 0, expires: now + 15 * 60_000 };
  if (attempt.count >= 8) {
    res.status(429).json({ error: "Too many submissions. Please try again in 15 minutes." });
    return;
  }
  if (parsed.data.requestId) {
    const [existing] = await db.select().from(inboxTable).where(eq(inboxTable.requestId, parsed.data.requestId));
    if (existing) {
      const responseSchema = type === "join" ? SubmitApplicationResponse : SubmitContactResponse;
      res.status(201).json(responseSchema.parse({
        id: existing.id, saved: true, emailSent: existing.emailStatus === "sent",
        message: "Your submission has already been saved in the group inbox.",
      }));
      return;
    }
  }
  attempt.count++;
  attempts.set(ipKey, attempt);
  const { requestId, website: _website, ...data } = parsed.data;
  const [entry] = await db.insert(inboxTable).values({
    id: randomUUID(), type, data, requestId,
  }).onConflictDoNothing().returning();
  if (!entry) {
    res.status(409).json({ error: "This submission has already been received." });
    return;
  }
  const delivered = await deliverInboxEmail(entry.id);
  const emailSent = delivered?.emailStatus === "sent";
  const responseSchema = type === "join" ? SubmitApplicationResponse : SubmitContactResponse;
  res.status(201).json(responseSchema.parse({
    id: entry.id, saved: true, emailSent,
    message: emailSent
      ? "Received and saved. An email notification was delivered to the group."
      : "Your submission is saved, but the email notification could not be confirmed. The group will still see it in their inbox.",
  }));
}
router.post("/contact", (req, res) => submit("contact", req, res));
router.post("/applications", (req, res) => submit("join", req, res));
export default router;
