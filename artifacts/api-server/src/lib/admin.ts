import { getAuth, clerkClient } from "@clerk/express";
import { db, adminAccessTable } from "@workspace/db";
import { inArray } from "drizzle-orm";
import type { Request, RequestHandler } from "express";

// Authorization is always checked against the local allowlist and a provider-
// verified address. A random first visitor can never claim administration.
export async function getAdminState(req: Request) {
  const { userId } = getAuth(req);
  if (!userId) return { authenticated: false, isAdmin: false };
  const user = await clerkClient.users.getUser(userId);
  const emails = user.emailAddresses
    .filter((entry) => entry.verification?.status === "verified")
    .map((entry) => entry.emailAddress.toLowerCase());
  const allowed = emails.length
    ? await db.select().from(adminAccessTable).where(inArray(adminAccessTable.email, emails))
    : [];
  return {
    authenticated: true,
    isAdmin: allowed.length > 0,
    name: user.firstName || user.username || "Administrator",
  };
}

export const requireAdmin: RequestHandler = async (req, res, next) => {
  try {
    const state = await getAdminState(req);
    if (!state.authenticated) {
      res.status(401).json({ error: "Please sign in to continue." });
      return;
    }
    if (!state.isAdmin) {
      res.status(403).json({ error: "Administrator access requires a verified, authorized email address. Sign in using the Gmail account connected by the site owner." });
      return;
    }
    // JSON and upload mutations must originate from this app, not a foreign site.
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("origin");
      const expectedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim() || req.get("host");
      if (origin && new URL(origin).host !== expectedHost) {
        res.status(403).json({ error: "Invalid request origin." });
        return;
      }
    }
    next();
  } catch (error) {
    req.log.error({ err: error }, "Administrator authorization failed");
    res.status(503).json({ error: "Unable to verify administrator access. Please try again." });
  }
};
