import { randomUUID } from "node:crypto";
import { ReplitConnectors } from "@replit/connectors-sdk";
import { db, contentRecordsTable, siteSettingsTable, adminAccessTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetSiteResponse } from "@workspace/api-zod";
import seed from "../data/site-seed.json";
import { logger } from "./logger";
import { importSourceAssets } from "./sourceAssets";

const liveOrigin = "https://mouchakscout.replit.app";
const empty = { en: "", bn: "" };
export async function initializeSite() {
  const [existing] = await db.select().from(siteSettingsTable).where(eq(siteSettingsTable.id, "main"));
  if (!existing) {
    // Copy the complete source data, preserving names, punctuation, translations,
    // identifiers, original dates and all media metadata without rewriting it.
    const source = GetSiteResponse.parse(seed);
    const records = source.records.map((record) => ({
      ...record,
      media: record.media.map((media) => ({
        ...media,
        url: media.url.startsWith("/") && !process.env.PRIVATE_OBJECT_DIR ? `${liveOrigin}${media.url}` : media.url,
      })),
    }));
    const sectionCards = [
      { slug: "cub", title: { en: "Cub Scout", bn: "কাব স্কাউট" }, motto: { en: "Do your best", bn: "যথাসাধ্য চেষ্টা করা" }, ageRange: "6–11" },
      { slug: "scout", title: { en: "Scout", bn: "স্কাউট" }, motto: { en: "Be prepared", bn: "সদা প্রস্তুত" }, ageRange: "11–17" },
      { slug: "rover", title: { en: "Rover Scout", bn: "রোভার স্কাউট" }, motto: { en: "Service", bn: "সেবা" }, ageRange: "17–25" },
    ].map((section, index) => ({
      id: randomUUID(), kind: "sections" as const, slug: section.slug,
      title: section.title, subtitle: section.motto, description: empty, details: empty,
      ageRange: section.ageRange, published: true, sortOrder: index, media: [],
      createdAt: new Date().toISOString(),
    }));
    await db.transaction(async (tx) => {
      await tx.insert(siteSettingsTable).values({ id: "main", data: source.settings }).onConflictDoNothing();
      await tx.insert(contentRecordsTable).values([...records, ...sectionCards].map((record) => ({
        id: record.id, kind: record.kind, data: record,
        published: record.published, sortOrder: record.sortOrder,
        createdAt: new Date(record.createdAt),
      }))).onConflictDoNothing();
    });
    logger.info({ records: records.length }, "Imported original bilingual website content");
  }
  const [bootstrapped] = await db.select().from(siteSettingsTable).where(eq(siteSettingsTable.id, "admin-bootstrap"));
  if (!bootstrapped) {
    // Resolve the authorized connected account without persisting personal
    // account information in source files or logging it.
    const connectors = new ReplitConnectors();
    const response = await connectors.proxy("google-mail", "/gmail/v1/users/me/profile", { method: "GET" });
    if (!response.ok) throw new Error(`Cannot identify connected administrator account (${response.status}).`);
    const profile = await response.json() as { emailAddress?: string };
    if (!profile.emailAddress) throw new Error("Connected Gmail profile has no email address.");
    await db.transaction(async (tx) => {
      await tx.insert(adminAccessTable).values({ email: profile.emailAddress!.toLowerCase() }).onConflictDoNothing();
      await tx.insert(siteSettingsTable).values({ id: "admin-bootstrap", data: { configured: true } }).onConflictDoNothing();
    });
    logger.info("Connected account authorized for administrator access");
  }
  await importSourceAssets();
}
