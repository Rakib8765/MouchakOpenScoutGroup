import { setAuthTokenGetter } from "@workspace/api-client-react";

const key = "mosg-admin-code-session";
const base = import.meta.env.BASE_URL.replace(/\/$/, "");
let token: string | null = null;
try { token = sessionStorage.getItem(key); } catch { /* Memory-only if browser storage is unavailable. */ }

export function getAdminToken() { return token; }
export function setAdminToken(next: string | null) {
  token = next;
  try {
    if (next) sessionStorage.setItem(key, next);
    else sessionStorage.removeItem(key);
  } catch { /* The in-memory session still works until reload. */ }
}

// This is the existing code-session transport, independent of identity providers.
setAuthTokenGetter(getAdminToken);

export async function requestAdminCodeSession(code: string): Promise<string> {
  const result = await codeRequest("/admin/code-session", { code });
  if (typeof result.token !== "string" || !result.token) throw new Error("The server did not return an access session.");
  return result.token;
}

export async function changeAdminCode(currentCode: string, newCode: string) {
  await codeRequest("/admin/code-change", { currentCode, newCode });
}

async function codeRequest(path: string, data: Record<string, string>): Promise<Record<string, unknown>> {
  const response = await fetch(`${base}/api${path}`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(data),
  });
  const result = await response.json() as Record<string, unknown>;
  if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "The request could not be completed.");
  return result;
}
