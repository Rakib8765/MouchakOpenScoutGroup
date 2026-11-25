import assert from "node:assert/strict";
import { readFile, writeFile, mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { clerkClient } from "@clerk/express";
import { db, pool, adminAccessTable } from "@workspace/db";
import { GetSiteResponse } from "@workspace/api-zod";

const root = path.resolve(import.meta.dirname, "../../../..");
const fixture = path.join(root, "generated-artifacts/verification/section-cards-original.json");
const origin = "http://localhost:80";
const mode = process.argv[2];
let sessionId: string | undefined;
try {
  assert(mode === "prepare" || mode === "restore", "Choose prepare or restore");
  const [admin] = await db.select().from(adminAccessTable);
  assert(admin);
  const { data: users } = await clerkClient.users.getUserList({ emailAddress: [admin.email] });
  assert(users[0], "Run API verification first to configure the owned admin account");
  const session = await clerkClient.sessions.createSession({ userId: users[0].id });
  sessionId = session.id;
  const token = (await clerkClient.sessions.getToken(session.id, undefined, 300)).jwt;
  async function api(apiPath: string, options: RequestInit = {}) {
    return fetch(`${origin}/api${apiPath}`, {
      ...options, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...options.headers },
    });
  }
  if (mode === "restore") {
    const cards = JSON.parse(await readFile(fixture, "utf8")) as { id: string }[];
    for (const card of cards) {
      const response = await api(`/admin/records/${card.id}`, { method: "PUT", body: JSON.stringify(card) });
      assert.equal(response.status, 200);
    }
    await unlink(fixture);
    console.log("Restored all three original Scout Section cards after the visual upload check.");
  } else {
    try {
      await readFile(fixture);
      throw new Error("Previous visual check still needs restoration.");
    } catch (error) {
      if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
    }
    const site = GetSiteResponse.parse(await (await api("/admin/site")).json());
    const cards = site.records.filter((r) => r.kind === "sections" && ["cub", "scout", "rover"].includes(r.slug || ""));
    assert.equal(cards.length, 3);
    await mkdir(path.dirname(fixture), { recursive: true });
    await writeFile(fixture, JSON.stringify(cards));
    const bytes = await readFile(path.join(root, "artifacts/mouchak-open-scout/public/images/scout-emblem.png"));
    for (const card of cards) {
      const uploadResponse = await api("/storage/uploads/request-url", {
        method: "POST", body: JSON.stringify({ name: `${card.slug}-verification.png`, size: bytes.length, contentType: "image/png" }),
      });
      assert.equal(uploadResponse.status, 200);
      const { uploadURL, objectPath } = await uploadResponse.json() as { uploadURL: string; objectPath: string };
      assert((await fetch(uploadURL, { method: "PUT", headers: { "Content-Type": "image/png" }, body: bytes })).ok);
      const completion = await api("/storage/uploads/complete", { method: "POST", body: JSON.stringify({ objectPath }) });
      assert.equal(completion.status, 200);
      const { url } = await completion.json() as { url: string };
      assert.equal((await api(`/admin/records/${card.id}`, {
        method: "PUT",
        body: JSON.stringify({ ...card, media: [{ url, type: "image", title: card.title, description: { en: "", bn: "" } }] }),
      })).status, 200);
      const fresh = GetSiteResponse.parse(await (await fetch(`${origin}/api/site`)).json());
      assert.equal(fresh.records.find((r) => r.id === card.id)?.media[0]?.url, url);
      assert(Buffer.from(await (await fetch(`${origin}${url}`)).arrayBuffer()).equals(bytes));
    }
    console.log("Three real uploaded emblem images saved and publicly served for Cub, Scout and Rover. Ready for visual capture, then restore.");
  }
} finally {
  if (sessionId) await clerkClient.sessions.revokeSession(sessionId);
  await pool.end();
}
