import { readFileSync } from "node:fs";
import { Miniflare } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { plans } from "../src/shared/plans";
import type { BibleProvider } from "../src/worker/provider";
import { handleUserData } from "../src/worker/user-data";

const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response('ok'); } }",
  compatibilityDate: "2026-07-01",
  d1Databases: ["DB"]
});
let db: D1Database;
const books = [...new Set(plans.flatMap((plan) => plan.books))].map((id) => ({ id, name: id, numberOfChapters: 10 }));
const provider: BibleProvider = {
  async listTranslations() {
    return [{ id: "eng_web", name: "WEB", language: "eng", numberOfBooks: 66, license: { publicDomain: true }, licenseUrl: "https://example.test" }];
  },
  async listBooks() { return books; },
  async getChapter(_translation, _book, number) {
    return { number, content: [{ type: "verse", number: 1, content: ["Example"] }], footnotes: [] };
  }
};

function call(user: string, method: string, path: string, data?: unknown) {
  return handleUserData(new Request(`https://bible.test${path}`, {
    method,
    body: data === undefined ? undefined : JSON.stringify(data)
  }), db, user, provider);
}

beforeAll(async () => {
  db = await mf.getD1Database("DB");
  const migration = readFileSync(new URL("../migrations/0002_user_data.sql", import.meta.url), "utf8");
  for (const statement of migration.split(";").map((part) => part.trim()).filter(Boolean)) await db.prepare(statement).run();
});
afterAll(async () => { await mf.dispose(); });

describe("private Bible data", () => {
  it("isolates notes and reading progress between users and allows corrections", async () => {
    await call("alice", "PUT", "/api/user/annotations", { passage: "JHN.1.1", bookmarked: true, note: "Private" });
    const created = await call("alice", "POST", "/api/user/enrollments", { planId: "nt-canonical-180", startDate: "2026-12-23", timezone: "Europe/Berlin" }) as { id: string };
    const alice = await call("alice", "GET", "/api/user/data") as { enrollments: { schedule_json: string }[] };
    const first = JSON.parse(alice.enrollments[0].schedule_json)[0][0] as string;
    await call("alice", "PUT", `/api/user/enrollments/${created.id}/completion`, { day: 1, passage: first, completed: true });
    await expect(call("bob", "PUT", `/api/user/enrollments/${created.id}/completion`, { day: 1, passage: first, completed: true })).rejects.toMatchObject({ status: 404 });
    await call("alice", "PATCH", `/api/user/enrollments/${created.id}`, { status: "paused" });
    await call("alice", "PATCH", `/api/user/enrollments/${created.id}`, { status: "active" });
    const resumed = await call("alice", "GET", "/api/user/data") as { completions: unknown[] };
    expect(resumed.completions).toHaveLength(1);
    const bob = await call("bob", "GET", "/api/user/data") as { annotations: unknown[]; enrollments: unknown[] };
    expect(bob.annotations).toEqual([]);
    expect(bob.enrollments).toEqual([]);
    await call("alice", "PUT", `/api/user/enrollments/${created.id}/completion`, { day: 1, passage: first, completed: false });
    const corrected = await call("alice", "GET", "/api/user/data") as { completions: unknown[] };
    expect(corrected.completions).toEqual([]);
  });

  it("schedules with FSRS and rejects stale or cross-user reviews", async () => {
    const created = await call("alice", "POST", "/api/user/cards", { passage: "JHN.1.1", translationId: "eng_web" }) as { id: string };
    await expect(call("bob", "POST", `/api/user/cards/${created.id}/reviews`, { version: 0, rating: 3, mode: "recall" })).rejects.toMatchObject({ status: 404 });
    const input = { version: 0, rating: 3, mode: "recall", eventId: crypto.randomUUID(), reviewedAt: new Date().toISOString() };
    const review = await call("alice", "POST", `/api/user/cards/${created.id}/reviews`, input) as { dueAt: string };
    expect(new Date(review.dueAt).getTime()).toBeGreaterThan(Date.now());
    expect(await call("alice", "POST", `/api/user/cards/${created.id}/reviews`, input)).toEqual(review);
    await expect(call("alice", "POST", `/api/user/cards/${created.id}/reviews`, { version: 0, rating: 3, mode: "recall" })).rejects.toMatchObject({ status: 409 });
    const exported = await call("alice", "GET", "/api/user/export") as { reviews: unknown[] };
    expect(exported.reviews).toHaveLength(1);
    const reviewed = await call("alice", "GET", "/api/user/data") as { recentReviews: { card_id: string; previous_reps: number }[] };
    expect(reviewed.recentReviews).toMatchObject([{ card_id: created.id, previous_reps: 0 }]);
    const other = await call("bob", "GET", "/api/user/data") as { recentReviews: unknown[] };
    expect(other.recentReviews).toEqual([]);
    await call("alice", "DELETE", "/api/user/data");
    const empty = await call("alice", "GET", "/api/user/data") as { cards: unknown[]; annotations: unknown[]; enrollments: unknown[] };
    expect(empty.cards).toEqual([]);
    expect(empty.annotations).toEqual([]);
    expect(empty.enrollments).toEqual([]);
  });
});
