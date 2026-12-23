import { createAuthClient } from "@desrius/auth-client";

const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
export const auth = createAuthClient(local ? "http://localhost:8788" : "https://auth.imantas.de");

export async function userApi<T>(method: string, path: string, data?: unknown): Promise<T> {
  const response = await auth.authenticatedFetch(path, {
    method,
    headers: data === undefined ? {} : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data)
  });
  if (!response.ok) {
    const payload: unknown = await response.json();
    const message = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string"
      ? payload.error : `HTTP ${response.status}`;
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}
