import { db, contentRecordsTable, siteSettingsTable } from "@workspace/db";
import { asc, desc, eq } from "drizzle-orm";
import { GetSiteResponse } from "@workspace/api-zod";

export async function loadSite(includeDrafts = false) {
  const [settings] = await db.select().from(siteSettingsTable).where(eq(siteSettingsTable.id, "main"));
  if (!settings) throw new Error("Website content has not been initialized.");
  const records = await db.select().from(contentRecordsTable)
    .where(includeDrafts ? undefined : eq(contentRecordsTable.published, true))
    .orderBy(asc(contentRecordsTable.sortOrder), desc(contentRecordsTable.createdAt));
  return GetSiteResponse.parse({
    settings: settings.data,
    records: records.map((row) => ({
      ...row.data,
      id: row.id,
      kind: row.kind,
      published: row.published,
      sortOrder: row.sortOrder,
      createdAt: row.createdAt.toISOString(),
    })),
  });
}

// Only persistent public image paths or HTTPS assets are accepted. Never save
// browser object URLs, base64 payloads, or expiring upload signatures.
export function isStableAssetUrl(url: string) {
  if (url === "") return true;
  if (/^\/api\/storage\/(?:objects\/uploads|public-objects)\/[a-zA-Z0-9_./-]+$/.test(url)) return true;
  if (/^\/images\/[a-zA-Z0-9_./-]+$/.test(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && !parsed.searchParams.has("X-Goog-Signature");
  } catch {
    return false;
  }
}
