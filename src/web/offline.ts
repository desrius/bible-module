import { scheduler, stateFromJson } from "../shared/scheduler";
import type { UserData } from "./Personal";
import { userApi } from "./api";

type Review = {
  eventId: string;
  cardId: string;
  version: number;
  rating: 1 | 2 | 3 | 4;
  mode: "recall" | "typed" | "cloze";
  reviewedAt: string;
};
export type OfflineSnapshot = { ownerId: string; data: UserData; reviews: Review[] };

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("imantas-bible-offline", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("data");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("data", mode);
    const request = operation(tx.objectStore("data"));
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Offline storage aborted")); };
  });
}

export async function readOffline(): Promise<OfflineSnapshot | null> {
  const snapshot = await transaction<OfflineSnapshot | undefined>("readonly", (store) => store.get("current"));
  if (snapshot && !Array.isArray(snapshot.data.recentReviews)) snapshot.data.recentReviews = [];
  return snapshot ?? null;
}

async function writeOffline(snapshot: OfflineSnapshot) {
  await transaction("readwrite", (store) => store.put(snapshot, "current"));
}

export async function removeOffline() {
  await transaction("readwrite", (store) => store.delete("current"));
}

async function cachePublic(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not cache ${path}: HTTP ${response.status}`);
  const headers = new Headers(response.headers);
  headers.set("x-bible-cached-at", String(Date.now()));
  await (await caches.open("imantas-bible-content-v1")).put(path, new Response(response.body, {
    status: response.status, statusText: response.statusText, headers
  }));
}

export async function saveOffline(ownerId: string, data: UserData) {
  const previous = await readOffline();
  if (previous && previous.ownerId !== ownerId && previous.reviews.length) throw new Error("Another account has unsynchronized reviews on this device");
  if (previous?.ownerId === ownerId && previous.reviews.length) throw new Error("Synchronize pending reviews before updating offline data");
  if (!("serviceWorker" in navigator) || !("caches" in window)) throw new Error("Offline cache is unavailable");
  await navigator.serviceWorker.ready;
  const paths = new Set<string>(["/api/translations", "/api/translations/eng_web/books", "/api/translations/deu_l12/books"]);
  const due = data.cards.filter((card) => !card.suspended && Date.parse(card.due_at) <= Date.now());
  for (const card of due) {
    const [book, chapter] = card.passage.split(".");
    paths.add(`/api/translations/${card.translation_id}/books/${book}/${chapter}`);
  }
  const active = data.enrollments.find((entry) => entry.status === "active");
  if (active) {
    const schedule: string[][] = JSON.parse(active.schedule_json);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: active.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const day = Math.max(0, Math.floor((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${active.start_date}T00:00:00Z`)) / 86400000));
    for (const passage of [...(schedule[day] ?? []), ...(schedule[day + 1] ?? [])]) {
      const [book, chapter] = passage.split(".");
      paths.add(`/api/translations/deu_l12/books/${book}/${chapter}`);
      paths.add(`/api/translations/eng_web/books/${book}/${chapter}`);
    }
  }
  const list = [...paths];
  for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(cachePublic));
  await writeOffline({ ownerId, data, reviews: [] });
}

export async function offlineReview(ownerId: string, cardId: string, version: number, rating: 1 | 2 | 3 | 4, mode: Review["mode"]) {
  const snapshot = await readOffline();
  if (!snapshot || snapshot.ownerId !== ownerId) throw new Error("No offline data for this account");
  const card = snapshot.data.cards.find((item) => item.id === cardId);
  if (!card || card.suspended || card.version !== version) throw new Error("Card changed; refresh before reviewing");
  const now = new Date();
  const result = (await scheduler).review({ card: stateFromJson(card.state_json), grade: rating, now });
  snapshot.reviews.push({ eventId: crypto.randomUUID(), cardId, version, rating, mode, reviewedAt: now.toISOString() });
  snapshot.data.recentReviews.push({ card_id: cardId, reviewed_at: now.toISOString(), rating, previous_reps: stateFromJson(card.state_json).reps });
  card.state_json = JSON.stringify(result.card);
  card.due_at = result.card.dueAt.toISOString();
  card.version++;
  await writeOffline(snapshot);
}

export async function syncOffline(ownerId: string) {
  let snapshot = await readOffline();
  if (!snapshot || snapshot.ownerId !== ownerId) return;
  while (snapshot.reviews.length) {
    const review = snapshot.reviews[0];
    await userApi("POST", `/api/user/cards/${review.cardId}/reviews`, {
      eventId: review.eventId, version: review.version, rating: review.rating, mode: review.mode, reviewedAt: review.reviewedAt
    });
    snapshot.reviews.shift();
    await writeOffline(snapshot);
  }
}
