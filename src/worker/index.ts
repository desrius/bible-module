import { ZodError } from "zod";
import { AuthenticationError, createAuthVerifier } from "@desrius/auth-server";
import { FreeUseBibleApiProvider, ProviderError } from "./provider";
import { handleUserData, HttpError } from "./user-data";

interface Env { ASSETS: Fetcher; DB: D1Database; AUTH_URL: string }
const provider = new FreeUseBibleApiProvider();
const verifiers = new Map<string, ReturnType<typeof createAuthVerifier>>();

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (url.pathname.startsWith("/api/user/")) {
      try {
        const issuer = env.AUTH_URL.replace(/\/+$/, "");
        const verifier = verifiers.get(issuer) ?? createAuthVerifier({ authUrl: issuer });
        verifiers.set(issuer, verifier);
        const user = await verifier.request(request);
        const data = await handleUserData(request, env.DB, user.id, provider);
        return Response.json(data, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
      } catch (error) {
        if (error instanceof AuthenticationError) return Response.json({ error: error.message }, { status: 401, headers: { "Cache-Control": "no-store" } });
        if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
        if (error instanceof ZodError) return Response.json({ error: "Invalid request" }, { status: 400, headers: { "Cache-Control": "no-store" } });
        if (error instanceof ProviderError) return Response.json({ error: error.message }, { status: error.status, headers: { "Cache-Control": "no-store" } });
        console.error("User data API failed", error);
        return Response.json({ error: "Internal error" }, { status: 500, headers: { "Cache-Control": "no-store" } });
      }
    }
    if (request.method !== "GET") return Response.json({ error: "Method not allowed" }, { status: 405 });
    try {
      let data: unknown;
      if (url.pathname === "/api/translations") data = await provider.listTranslations();
      else {
        const books = /^\/api\/translations\/([^/]+)\/books$/.exec(url.pathname);
        const chapter = /^\/api\/translations\/([^/]+)\/books\/([^/]+)\/(\d+)$/.exec(url.pathname);
        if (books) data = await provider.listBooks(books[1]);
        else if (chapter) data = await provider.getChapter(chapter[1], chapter[2], Number(chapter[3]));
        else return Response.json({ error: "Not found" }, { status: 404 });
      }
      return Response.json(data, { headers: { "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
    } catch (error) {
      if (error instanceof ProviderError) return Response.json({ error: error.message }, { status: error.status });
      console.error("Bible API error", error);
      return Response.json({ error: error instanceof ZodError ? "Invalid Bible provider response" : "Internal error" }, { status: error instanceof ZodError ? 502 : 500 });
    }
  }
};
