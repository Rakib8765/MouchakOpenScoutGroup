import { Readable } from "node:stream";
import { Router, type IRouter, type Response } from "express";
import { getAuth } from "@clerk/express";
import { db, uploadsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  RequestUploadUrlBody, RequestUploadUrlResponse,
  CompleteUploadBody, CompleteUploadResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../lib/admin";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";
import { setObjectAclPolicy } from "../lib/objectAcl";

const router: IRouter = Router();
const storage = new ObjectStorageService();
export const storageUnavailable = "Persistent image storage is not available yet. The owner must finish setting up App Storage. Your previous image has not been changed.";

router.post("/storage/uploads/request-url", requireAdmin, async (req, res): Promise<void> => {
  const parsed = RequestUploadUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Choose a JPG, PNG, WebP or GIF image up to 10 MB." });
    return;
  }
  if (!process.env.PRIVATE_OBJECT_DIR) {
    res.status(503).json({ error: storageUnavailable });
    return;
  }
  const uploadURL = await storage.getObjectEntityUploadURL();
  const objectPath = storage.normalizeObjectEntityPath(uploadURL);
  await db.insert(uploadsTable).values({
    objectPath, ownerId: getAuth(req).userId!, ...parsed.data,
  });
  res.json(RequestUploadUrlResponse.parse({ uploadURL, objectPath }));
});

export function matchesImageType(bytes: Buffer, contentType: string) {
  if (contentType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (contentType === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (contentType === "image/gif") return /^GIF8[79]a/.test(bytes.subarray(0, 6).toString());
  if (contentType === "image/webp") return bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
  return false;
}

router.post("/storage/uploads/complete", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CompleteUploadBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid upload path." });
    return;
  }
  const [upload] = await db.select().from(uploadsTable).where(and(
    eq(uploadsTable.objectPath, parsed.data.objectPath),
    eq(uploadsTable.ownerId, getAuth(req).userId!),
  ));
  if (!upload) {
    res.status(404).json({ error: "Upload not found." });
    return;
  }
  try {
    const file = await storage.getObjectEntityFile(upload.objectPath);
    const [metadata] = await file.getMetadata();
    if (Number(metadata.size) !== upload.size || metadata.contentType !== upload.contentType) {
      res.status(400).json({ error: "Uploaded image size or type does not match. Please upload again." });
      return;
    }
    const [header] = await file.download({ start: 0, end: 15 });
    if (!matchesImageType(header, upload.contentType)) {
      res.status(400).json({ error: "This file is not a valid supported image." });
      return;
    }
    await setObjectAclPolicy(file, { owner: upload.ownerId, visibility: "public" });
    await db.update(uploadsTable).set({ complete: true }).where(eq(uploadsTable.objectPath, upload.objectPath));
    res.json(CompleteUploadResponse.parse({
      objectPath: upload.objectPath, url: `/api/storage${upload.objectPath}`,
    }));
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      res.status(409).json({ error: "Image upload has not finished. Please try again." });
      return;
    }
    throw error;
  }
});

async function streamImage(response: globalThis.Response, res: Response) {
  res.status(response.status);
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!response.body) { res.end(); return; }
  Readable.fromWeb(response.body as ReadableStream<Uint8Array>).on("error", () => res.destroy()).pipe(res);
}
router.get("/storage/objects/*path", async (req, res): Promise<void> => {
  const path = Array.isArray(req.params.path) ? req.params.path.join("/") : req.params.path;
  const objectPath = `/objects/${path}`;
  if (!/^\/objects\/uploads\/[a-f0-9-]+$/.test(objectPath)) {
    res.status(404).json({ error: "Image not found." });
    return;
  }
  const [upload] = await db.select().from(uploadsTable).where(and(
    eq(uploadsTable.objectPath, objectPath), eq(uploadsTable.complete, true),
  ));
  if (!upload) {
    res.status(404).json({ error: "Image not found." });
    return;
  }
  try {
    const file = await storage.getObjectEntityFile(objectPath);
    await streamImage(await storage.downloadObject(file), res);
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "Image not found." });
      return;
    }
    throw error;
  }
});
router.get("/storage/public-objects/*filePath", async (req, res): Promise<void> => {
  if (!process.env.PUBLIC_OBJECT_SEARCH_PATHS) {
    res.status(503).json({ error: storageUnavailable });
    return;
  }
  const path = Array.isArray(req.params.filePath) ? req.params.filePath.join("/") : req.params.filePath;
  if (path.includes("..")) { res.sendStatus(400); return; }
  const file = await storage.searchPublicObject(path);
  if (!file) { res.status(404).json({ error: "Image not found." }); return; }
  await streamImage(await storage.downloadObject(file), res);
});
export default router;
