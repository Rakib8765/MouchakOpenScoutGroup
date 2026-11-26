import type { Request, RequestHandler } from "express";
import { extractBearerToken, verifyAdminCodeToken } from "./adminCode";

// Only the existing server-verified code session grants administrator access.
export async function getAdminState(req: Request) {
  const codeToken = extractBearerToken(req);
  if (codeToken && (await verifyAdminCodeToken(codeToken))) {
    return { authenticated: true, isAdmin: true, name: "Administrator" };
  }
  return { authenticated: false, isAdmin: false };
}

export const requireAdmin: RequestHandler = async (req, res, next) => {
  try {
    const state = await getAdminState(req);
    if (!state.authenticated) {
      res.status(401).json({ error: "Enter your admin access code to continue." });
      return;
    }
    if (!state.isAdmin) {
      res.status(403).json({ error: "A valid admin access-code session is required." });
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
    // A shared, server-verified code represents the site's administrator, not a
    // third-party identity. Keep upload ownership stable across code sessions.
    res.locals.adminOwnerId = "admin-code:main";
    next();
  } catch (error) {
    req.log.error({ err: error }, "Administrator authorization failed");
    res.status(503).json({ error: "Unable to verify administrator access. Please try again." });
  }
};
