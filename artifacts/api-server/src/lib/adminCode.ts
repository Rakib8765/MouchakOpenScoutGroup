import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { adminCodeTable, db } from "@workspace/db";

const ROW_ID = "main";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;

const attempts = new Map<string, { count: number; resetAt: number }>();

export function isCodeRateLimited(key: string): boolean {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) { attempts.delete(key); return false; }
  return entry.count >= MAX_ATTEMPTS;
}

export function recordCodeAttempt(key: string, ok: boolean): void {
  if (ok) { attempts.delete(key); return; }
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) { attempts.set(key, { count: 1, resetAt: now + ATTEMPT_WINDOW_MS }); } else { entry.count += 1; }
}
function hashCode(code: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(code, salt, 64).toString("hex");
  return salt + ":" + derived;
}

function verifyHash(code: string, stored: string): boolean {
  const parts = stored.split(":");
  const salt = parts[0];
  const derived = parts[1];
  if (!salt || !derived) return false;
  const candidate = scryptSync(code, salt, 64);
  const expected = Buffer.from(derived, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function hashEquals(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}
export async function getAdminCodeRow() {
  const rows = await db.select().from(adminCodeTable).where(eq(adminCodeTable.id, ROW_ID));
  return rows[0] ?? null;
}

export async function isAdminCodeSet(): Promise<boolean> {
  const row = await getAdminCodeRow();
  return Boolean(row && row.codeHash);
}

export async function verifyAdminCode(code: string): Promise<boolean> {
  const row = await getAdminCodeRow();
  if (!row) return false;
  return verifyHash(code, row.codeHash);
}

export async function setAdminCode(code: string): Promise<void> {
  const codeHash = hashCode(code);
  await db.insert(adminCodeTable).values({ id: ROW_ID, codeHash, tokenHash: null, tokenExpiresAt: null }).onConflictDoUpdate({ target: adminCodeTable.id, set: { codeHash, tokenHash: null, tokenExpiresAt: null, updatedAt: new Date() } });
}
export async function createAdminCodeSession(): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const tokenExpiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.update(adminCodeTable).set({ tokenHash: hashToken(token), tokenExpiresAt, updatedAt: new Date() }).where(eq(adminCodeTable.id, ROW_ID));
  return token;
}

export async function clearAdminCodeSession(): Promise<void> {
  await db.update(adminCodeTable).set({ tokenHash: null, tokenExpiresAt: null, updatedAt: new Date() }).where(eq(adminCodeTable.id, ROW_ID));
}
export async function verifyAdminCodeToken(token: string | null | undefined): Promise<boolean> {
  if (!token) return false;
  const row = await getAdminCodeRow();
  if (!row || !row.tokenHash || !row.tokenExpiresAt) return false;
  if (row.tokenExpiresAt.getTime() <= Date.now()) return false;
  return hashEquals(hashToken(token), row.tokenHash);
}

export function extractBearerToken(req: { get(name: string): string | undefined }): string | null {
  const header = req.get("authorization");
  if (!header) return null;
  const parts = header.trim().split(" ");
  if (parts.length !== 2 || parts[0].toLowerCase() !== "bearer") return null;
  return parts[1];
}
