import { ReplitConnectors } from "@replit/connectors-sdk";
import { db, inboxTable } from "@workspace/db";
import { and, eq, inArray } from "drizzle-orm";
import { logger } from "./logger";

const connectors = new ReplitConnectors();
const recipient = "mouchakopenscoutgroup.0@gmail.com";

export async function deliverInboxEmail(id: string) {
  // Atomically claim delivery. Concurrent retries must not send duplicates.
  const [entry] = await db.update(inboxTable).set({ emailStatus: "sending" })
    .where(and(eq(inboxTable.id, id), inArray(inboxTable.emailStatus, ["pending", "failed"])))
    .returning();
  if (!entry) {
    const [existing] = await db.select().from(inboxTable).where(eq(inboxTable.id, id));
    return existing;
  }
  const label = entry.type === "join" ? "Join application" : "Contact message";
  const subject = `MouchakOpenScout — ${label} — ${String(entry.data.name || "").replace(/[\r\n]/g, " ")}`;
  const body = [
    `${label} received through MouchakOpenScout.`,
    `Submission ID: ${id}`,
    "",
    ...Object.entries(entry.data).map(([key, value]) => `${key}: ${String(value)}`),
    "",
    "This submission is also saved in the website Admin inbox.",
  ].join("\n");
  const raw = Buffer.from([
    `To: ${recipient}`,
    `Reply-To: ${String(entry.data.email).replace(/[\r\n]/g, "")}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`,
    `Message-ID: <${id}@mouchakopenscout.local>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(body).toString("base64"),
  ].join("\r\n")).toString("base64url");
  try {
    const response = await connectors.proxy("google-mail", "/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
    });
    if (!response.ok) {
      // A known rejection can be retried manually. An uncertain transport error
      // below is NOT automatically retried, because Gmail may have sent it.
      logger.warn({ status: response.status, submissionId: id }, "Email notification rejected");
      const [failed] = await db.update(inboxTable).set({ emailStatus: "failed" })
        .where(eq(inboxTable.id, id)).returning();
      return failed;
    }
    const sent = await response.json() as { id?: string };
    const [saved] = await db.update(inboxTable).set({
      emailStatus: "sent", gmailMessageId: sent.id || null,
    }).where(eq(inboxTable.id, id)).returning();
    return saved;
  } catch {
    logger.warn({ submissionId: id }, "Email delivery outcome uncertain; manual verification required");
    const [saved] = await db.update(inboxTable).set({ emailStatus: "uncertain" })
      .where(eq(inboxTable.id, id)).returning();
    return saved;
  }
}
