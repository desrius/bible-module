import { z } from "zod";
import { generateSchedule, plans } from "../shared/plans";
import { scheduler, stateFromJson } from "../shared/scheduler";
import type { BibleProvider } from "./provider";

export class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

const passageSchema = z.string().regex(/^[A-Z0-9]{3}\.[1-9]\d{0,2}(?:\.[1-9]\d{0,2}(?:-[1-9]\d{0,2})?)?$/);
const memoryPassageSchema = passageSchema.refine((value) => {
  const [, , verses] = value.split(".");
  if (!verses) return false;
  const [start, end = start] = verses.split("-").map(Number);
  return end >= start && end <= 200;
});
const idSchema = z.string().uuid();
type Enrollment = { id: string; plan_id: string; start_date: string; timezone: string; status: string; schedule_json: string; created_at: string };
type MemoryCard = { id: string; passage: string; translation_id: string; state_json: string; due_at: string; suspended: number; version: number; created_at: string };

async function body(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 16384) throw new HttpError(413, "Request too large");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > 16384) throw new HttpError(413, "Request too large");
  try { return JSON.parse(text); } catch { throw new HttpError(400, "Invalid JSON"); }
}

async function enrollment(db: D1Database, user: string, id: string): Promise<Enrollment> {
  const row = await db.prepare("SELECT id, plan_id, start_date, timezone, status, schedule_json, created_at FROM enrollments WHERE id = ? AND user_id = ?").bind(id, user).first<Enrollment>();
  if (!row) throw new HttpError(404, "Enrollment not found");
  return row;
}

async function memoryCard(db: D1Database, user: string, id: string): Promise<MemoryCard> {
  const row = await db.prepare("SELECT id, passage, translation_id, state_json, due_at, suspended, version, created_at FROM memory_cards WHERE id = ? AND user_id = ?").bind(id, user).first<MemoryCard>();
  if (!row) throw new HttpError(404, "Card not found");
  return row;
}

function dateValid(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function handleUserData(request: Request, db: D1Database, user: string, provider: BibleProvider): Promise<unknown> {
  const path = new URL(request.url).pathname;
  const method = request.method;
  if (path === "/api/user/data" && method === "GET") {
    const [enrollments, completions, annotations, cards, recentReviews] = await db.batch([
      db.prepare("SELECT id, plan_id, start_date, timezone, status, schedule_json, created_at FROM enrollments WHERE user_id = ? ORDER BY created_at DESC").bind(user),
      db.prepare("SELECT enrollment_id, day, passage, completed_at FROM reading_completions WHERE user_id = ?").bind(user),
      db.prepare("SELECT passage, bookmarked, note, updated_at FROM annotations WHERE user_id = ?").bind(user),
      db.prepare("SELECT id, passage, translation_id, state_json, due_at, suspended, version, created_at FROM memory_cards WHERE user_id = ? ORDER BY due_at").bind(user),
      db.prepare("SELECT card_id, reviewed_at, rating, json_extract(state_before, '$.reps') AS previous_reps FROM memory_reviews WHERE user_id = ? AND reviewed_at >= ? ORDER BY reviewed_at").bind(user, new Date(Date.now() - 2 * 86400000).toISOString())
    ]);
    return { enrollments: enrollments.results, completions: completions.results, annotations: annotations.results, cards: cards.results, recentReviews: recentReviews.results };
  }
  if (path === "/api/user/export" && method === "GET") {
    const data = await handleUserData(new Request(request.url.replace("/export", "/data")), db, user, provider);
    const reviews = await db.prepare("SELECT card_id, reviewed_at, rating, response_mode, state_before, state_after, review_log, scheduler_version FROM memory_reviews WHERE user_id = ? ORDER BY reviewed_at").bind(user).all();
    return { exportedAt: new Date().toISOString(), data, reviews: reviews.results };
  }
  if (path === "/api/user/data" && method === "DELETE") {
    await db.batch([
      db.prepare("DELETE FROM memory_reviews WHERE user_id = ?").bind(user),
      db.prepare("DELETE FROM memory_cards WHERE user_id = ?").bind(user),
      db.prepare("DELETE FROM reading_completions WHERE user_id = ?").bind(user),
      db.prepare("DELETE FROM enrollments WHERE user_id = ?").bind(user),
      db.prepare("DELETE FROM annotations WHERE user_id = ?").bind(user)
    ]);
    return { ok: true };
  }
  if (path === "/api/user/enrollments" && method === "POST") {
    const input = z.object({ planId: z.string(), startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), timezone: z.string().min(1).max(100) }).parse(await body(request));
    const plan = plans.find((item) => item.id === input.planId);
    if (!plan || !dateValid(input.startDate)) throw new HttpError(400, "Invalid plan or start date");
    try { new Intl.DateTimeFormat("en", { timeZone: input.timezone }); } catch { throw new HttpError(400, "Invalid timezone"); }
    const schedule = generateSchedule(plan, await provider.listBooks("eng_web"));
    const id = crypto.randomUUID();
    const result = await db.prepare("INSERT INTO enrollments(id,user_id,plan_id,start_date,timezone,status,schedule_json,created_at) SELECT ?,?,?,?,?,'active',?,? WHERE NOT EXISTS (SELECT 1 FROM enrollments WHERE user_id = ? AND status = 'active')")
      .bind(id, user, plan.id, input.startDate, input.timezone, JSON.stringify(schedule), new Date().toISOString(), user).run();
    if (!result.meta.changes) throw new HttpError(409, "Pause or archive the active plan first");
    return { id };
  }
  const enrollmentMatch = /^\/api\/user\/enrollments\/([^/]+)$/.exec(path);
  if (enrollmentMatch && method === "PATCH") {
    const id = idSchema.parse(enrollmentMatch[1]);
    const input = z.object({ status: z.enum(["active", "paused", "archived"]) }).parse(await body(request));
    await enrollment(db, user, id);
    const result = await db.prepare("UPDATE enrollments SET status = ? WHERE id = ? AND user_id = ? AND (? <> 'active' OR NOT EXISTS (SELECT 1 FROM enrollments WHERE user_id = ? AND status = 'active' AND id <> ?))")
      .bind(input.status, id, user, input.status, user, id).run();
    if (!result.meta.changes) throw new HttpError(409, "Another plan is active");
    return { ok: true };
  }
  const completionMatch = /^\/api\/user\/enrollments\/([^/]+)\/completion$/.exec(path);
  if (completionMatch && method === "PUT") {
    const id = idSchema.parse(completionMatch[1]);
    const input = z.object({ day: z.number().int().positive(), passage: passageSchema, completed: z.boolean() }).parse(await body(request));
    const current = await enrollment(db, user, id);
    const schedule = z.array(z.array(passageSchema)).parse(JSON.parse(current.schedule_json));
    if (!schedule[input.day - 1]?.includes(input.passage)) throw new HttpError(400, "Passage not in schedule");
    if (input.completed) {
      await db.prepare("INSERT INTO reading_completions(enrollment_id,user_id,day,passage,completed_at) VALUES(?,?,?,?,?) ON CONFLICT(enrollment_id,day,passage) DO NOTHING")
        .bind(id, user, input.day, input.passage, new Date().toISOString()).run();
    } else {
      await db.prepare("DELETE FROM reading_completions WHERE enrollment_id = ? AND user_id = ? AND day = ? AND passage = ?").bind(id, user, input.day, input.passage).run();
    }
    return { ok: true };
  }
  if (path === "/api/user/annotations" && method === "PUT") {
    const input = z.object({ passage: passageSchema, bookmarked: z.boolean(), note: z.string().max(10000) }).parse(await body(request));
    await db.prepare("INSERT INTO annotations(user_id,passage,bookmarked,note,updated_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id,passage) DO UPDATE SET bookmarked=excluded.bookmarked,note=excluded.note,updated_at=excluded.updated_at")
      .bind(user, input.passage, Number(input.bookmarked), input.note, new Date().toISOString()).run();
    return { ok: true };
  }
  if (path === "/api/user/cards" && method === "POST") {
    const input = z.object({ passage: memoryPassageSchema, translationId: z.string().max(50) }).parse(await body(request));
    if (!(await provider.listTranslations()).some((item) => item.id === input.translationId)) throw new HttpError(400, "Translation not approved");
    const [book, chapter, verses] = input.passage.split(".");
    const [start, end = start] = verses.split("-").map(Number);
    const text = await provider.getChapter(input.translationId, book, Number(chapter));
    if (!Array.from({ length: end - start + 1 }, (_, i) => start + i).every((number) => text.content.some((item) => item.type === "verse" && item.number === number))) {
      throw new HttpError(400, "Passage not available in translation");
    }
    const now = new Date();
    const card = (await scheduler).newCard({ now });
    const result = await db.prepare("INSERT INTO memory_cards(id,user_id,passage,translation_id,state_json,due_at,created_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,passage) DO NOTHING")
      .bind(card.cardId, user, input.passage, input.translationId, JSON.stringify(card), card.dueAt.toISOString(), now.toISOString()).run();
    if (!result.meta.changes) throw new HttpError(409, "Passage already in memory cards");
    return { id: card.cardId };
  }
  const cardMatch = /^\/api\/user\/cards\/([^/]+)$/.exec(path);
  if (cardMatch && method === "DELETE") {
    const id = idSchema.parse(cardMatch[1]);
    await memoryCard(db, user, id);
    await db.batch([
      db.prepare("DELETE FROM memory_reviews WHERE card_id = ? AND user_id = ?").bind(id, user),
      db.prepare("DELETE FROM memory_cards WHERE id = ? AND user_id = ?").bind(id, user)
    ]);
    return { ok: true };
  }
  if (cardMatch && method === "PATCH") {
    const id = idSchema.parse(cardMatch[1]);
    const input = z.object({ version: z.number().int().nonnegative(), suspended: z.boolean().optional(), reset: z.boolean().optional() }).refine((value) => value.suspended !== undefined || value.reset === true).parse(await body(request));
    const current = await memoryCard(db, user, id);
    const next = input.reset ? (await scheduler).newCard({ now: new Date(), cardId: id }) : stateFromJson(current.state_json);
    const result = await db.prepare("UPDATE memory_cards SET suspended=?, state_json=?, due_at=?, version=version+1 WHERE id=? AND user_id=? AND version=?")
      .bind(input.suspended === undefined ? current.suspended : Number(input.suspended), JSON.stringify(next), next.dueAt.toISOString(), id, user, input.version).run();
    if (!result.meta.changes) throw new HttpError(409, "Card changed; refresh and try again");
    return { ok: true };
  }
  const reviewMatch = /^\/api\/user\/cards\/([^/]+)\/reviews$/.exec(path);
  if (reviewMatch && method === "POST") {
    const id = idSchema.parse(reviewMatch[1]);
    const input = z.object({
      version: z.number().int().nonnegative(),
      rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
      mode: z.enum(["recall", "typed", "cloze"]),
      eventId: idSchema.optional(),
      reviewedAt: z.string().datetime().optional()
    }).refine((value) => (value.eventId === undefined) === (value.reviewedAt === undefined)).parse(await body(request));
    async function existingReview() {
      if (!input.eventId) return null;
      const event = await db.prepare("SELECT card_id, reviewed_at, rating, response_mode, state_after FROM memory_reviews WHERE id=? AND user_id=?")
        .bind(input.eventId, user).first<{ card_id: string; reviewed_at: string; rating: number; response_mode: string; state_after: string }>();
      if (!event) return null;
      if (event.card_id !== id || event.reviewed_at !== input.reviewedAt || event.rating !== input.rating || event.response_mode !== input.mode) {
        throw new HttpError(409, "Review ID already used");
      }
      return { dueAt: stateFromJson(event.state_after).dueAt.toISOString() };
    }
    const previous = await existingReview();
    if (previous) return previous;
    const current = await memoryCard(db, user, id);
    if (current.suspended) throw new HttpError(409, "Card is suspended");
    const now = input.reviewedAt ? new Date(input.reviewedAt) : new Date();
    if (now.getTime() > Date.now() + 300000 || now.getTime() < Date.now() - 90 * 86400000 || now.getTime() < Date.parse(current.created_at)) {
      throw new HttpError(400, "Invalid review time");
    }
    const before = stateFromJson(current.state_json);
    if (before.lastReviewAt && now.getTime() < before.lastReviewAt.getTime()) throw new HttpError(409, "Review is older than the last review");
    const result = (await scheduler).review({ card: before, grade: input.rating, now });
    const after = JSON.stringify(result.card);
    const responses = await db.batch([
      db.prepare("INSERT INTO memory_reviews(id,card_id,user_id,reviewed_at,rating,response_mode,state_before,state_after,review_log,scheduler_version) SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM memory_cards WHERE id=? AND user_id=? AND version=? AND suspended=0)")
        .bind(input.eventId ?? crypto.randomUUID(), id, user, now.toISOString(), input.rating, input.mode, current.state_json, after, JSON.stringify(result.revlog), "ts-fsrs@6.0.1/FSRS-7", id, user, input.version),
      db.prepare("UPDATE memory_cards SET state_json=?,due_at=?,version=version+1 WHERE id=? AND user_id=? AND version=? AND suspended=0")
        .bind(after, result.card.dueAt.toISOString(), id, user, input.version)
    ]);
    if (!responses[0].meta.changes || !responses[1].meta.changes) {
      const retry = await existingReview();
      if (retry) return retry;
      throw new HttpError(409, "Card changed; refresh and try again");
    }
    return { dueAt: result.card.dueAt.toISOString() };
  }
  throw new HttpError(404, "Not found");
}
