import { db, uploadsTable, contentRecordsTable, siteSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { objectStorageClient, ObjectStorageService } from "./objectStorage";
import { setObjectAclPolicy } from "./objectAcl";
import seed from "../data/site-seed.json";
import { logger } from "./logger";

const sourceOrigin = "https://mouchakscout.replit.app";

/**
 * Import the owner's public source media into this project's bucket. Reuse the
 * source UUIDs as stable keys, so public content is independent of the old app.
 * Existing objects are never overwritten. Subsequent fresh databases can reuse
 * these same files without depending on the source site.
 */
export async function importSourceAssets() {
  if (!process.env.PRIVATE_OBJECT_DIR) return;
  const [done] = await db.select().from(siteSettingsTable).where(eq(siteSettingsTable.id, "source-assets-imported"));
  if (done) return;
  const storage = new ObjectStorageService();
  const dir = storage.getPrivateObjectDir().replace(/^\/|\/$/g, "");
  const [bucketName, ...prefix] = dir.split("/");
  const bucket = objectStorageClient.bucket(bucketName!);
  const paths = [...new Set(seed.records.flatMap((record) => record.media.map((media) => media.url)))]
    .filter((path) => /^\/api\/storage\/objects\/uploads\/[a-f0-9-]+$/.test(path));
  let index = 0;
  async function worker() {
    while (index < paths.length) {
      const path = paths[index++]!;
      const objectPath = path.slice("/api/storage".length);
      const objectName = [...prefix, objectPath.slice("/objects/".length)].join("/");
      const file = bucket.file(objectName);
      const [exists] = await file.exists();
      if (!exists) {
        const response = await fetch(`${sourceOrigin}${path}`, { signal: AbortSignal.timeout(60_000) });
        if (!response.ok) throw new Error(`Source media import failed with HTTP ${response.status}`);
        const contentType = response.headers.get("content-type")?.split(";")[0] || "image/jpeg";
        const bytes = Buffer.from(await response.arrayBuffer());
        await file.save(bytes, { resumable: false, contentType });
        await setObjectAclPolicy(file, { owner: "source-import", visibility: "public" });
      }
      const [metadata] = await file.getMetadata();
      await db.insert(uploadsTable).values({
        objectPath, ownerId: "source-import", name: path.split("/").pop()!,
        contentType: metadata.contentType || "image/jpeg", size: Number(metadata.size), complete: true,
      }).onConflictDoNothing();
    }
  }
  await Promise.all(Array.from({ length: 5 }, () => worker()));
  const records = await db.select().from(contentRecordsTable);
  await db.transaction(async (tx) => {
    for (const record of records) {
      const data = record.data;
      const media = data.media as { url: string; [key: string]: unknown }[] | undefined;
      if (!media?.some((item) => item.url.startsWith(`${sourceOrigin}/api/storage/objects/uploads/`))) continue;
      await tx.update(contentRecordsTable).set({
        data: { ...data, media: media.map((item) => ({
          ...item,
          url: item.url.startsWith(`${sourceOrigin}/api/storage/objects/uploads/`)
            ? item.url.slice(sourceOrigin.length) : item.url,
        })) },
      }).where(eq(contentRecordsTable.id, record.id));
    }
    await tx.insert(siteSettingsTable).values({
      id: "source-assets-imported", data: { imported: paths.length },
    }).onConflictDoNothing();
  });
  logger.info({ images: paths.length }, "Original website images imported into this project's persistent storage");
}
