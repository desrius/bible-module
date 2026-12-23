import { useState, type FormEvent } from "react";
import { chapterSchema, translationSchema, type Book, type Chapter } from "../shared/types";
import type { Locale } from "./Personal";

type Result = { passage: string; label: string; text?: string };
const labels = {
  de: { title: "Suche", query: "Stelle oder Text", search: "Suchen", hint: "Die Textsuche durchsucht nur auf diesem Gerät gespeicherte Kapitel (höchstens 50 Treffer).", empty: "Keine Treffer.", error: "Suche nicht verfügbar. Bitte lade die Übersetzung erneut." },
  en: { title: "Search", query: "Reference or text", search: "Search", hint: "Text search only includes chapters cached on this device (up to 50 results).", empty: "No results.", error: "Search unavailable. Please reload the translation." },
  lt: { title: "Paieška", query: "Nuoroda arba tekstas", search: "Ieškoti", hint: "Teksto paieška apima tik šiame įrenginyje išsaugotus skyrius (iki 50 rezultatų).", empty: "Rezultatų nėra.", error: "Paieška nepasiekiama. Įkelkite vertimą iš naujo." }
} as const;

export function referenceResult(query: string, books: Book[]): Result | null {
  const match = /^(.+?)\s+(\d{1,3})(?:[:.](\d{1,3}))?$/.exec(query.trim());
  if (!match) return null;
  const book = books.find((item) => item.id.toLocaleLowerCase() === match[1].toLocaleLowerCase() || item.name.toLocaleLowerCase() === match[1].toLocaleLowerCase());
  const chapter = Number(match[2]);
  const verse = match[3] && Number(match[3]);
  if (!book || chapter < 1 || chapter > book.numberOfChapters || (match[3] && !verse)) return null;
  return { passage: `${book.id}.${chapter}${verse ? `.${verse}` : ""}`, label: `${book.name} ${chapter}${verse ? `:${verse}` : ""}` };
}

export function chapterResults(query: string, book: Book, chapter: Chapter): Result[] {
  const term = query.toLocaleLowerCase();
  return chapter.content.flatMap((item) => {
    if (item.type !== "verse") return [];
    const text = item.content.map((part) => typeof part === "string" ? part : part.text ?? "").join("");
    return text.toLocaleLowerCase().includes(term) ? [{ passage: `${book.id}.${chapter.number}.${item.number}`, label: `${book.name} ${chapter.number}:${item.number}`, text }] : [];
  });
}

export function Search({ locale, books, translationId, openPassage }: { locale: Locale; books: Book[]; translationId: string; openPassage: (passage: string) => void }) {
  const t = labels[locale];
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [error, setError] = useState(false);
  const [working, setWorking] = useState(false);

  async function search(event: FormEvent) {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    setWorking(true);
    setError(false);
    setResults(null);
    try {
      const result = referenceResult(term, books);
      if (result) { setResults([result]); return; }
      if (!("caches" in window)) throw new Error("Cache storage unavailable");
      const cache = await caches.open("imantas-bible-content-v1");
      const catalog = await cache.match("/api/translations");
      const checkedAt = Number(catalog?.headers.get("x-bible-cached-at") || 0);
      if (!catalog || Date.now() - checkedAt > 86400000) throw new Error("Translation approval is stale");
      const entries: unknown = await catalog.json();
      if (!Array.isArray(entries) || !entries.some((entry) => {
        const parsed = translationSchema.safeParse(entry);
        return parsed.success && parsed.data.id === translationId;
      })) throw new Error("Translation is not approved");
      const prefix = `/api/translations/${translationId}/books/`;
      const found: Result[] = [];
      for (const request of await cache.keys()) {
        const path = new URL(request.url).pathname;
        if (!path.startsWith(prefix)) continue;
        const match = /^([A-Z0-9]{3})\/(\d+)$/.exec(path.slice(prefix.length));
        const book = match && books.find((item) => item.id === match[1]);
        if (!book) continue;
        const response = await cache.match(request);
        if (!response) continue;
        const chapter = chapterSchema.parse(await response.json());
        found.push(...chapterResults(term, book, chapter).slice(0, 50 - found.length));
        if (found.length >= 50) break;
      }
      setResults(found);
    } catch (reason) { console.error(reason); setError(true); }
    finally { setWorking(false); }
  }

  return <section className="search"><h2>{t.title}</h2><form onSubmit={(event) => void search(event)} className="row">
    <label>{t.query}<input value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    <button disabled={working || !query.trim()}>{t.search}</button>
  </form><p>{t.hint}</p>{error && <p role="alert" className="error">{t.error}</p>}
    {results && (results.length ? <ul className="item-list">{results.map((result) => <li key={result.passage}><button onClick={() => openPassage(result.passage)}>{result.label}</button>{result.text && <span>{result.text}</span>}</li>)}</ul> : <p role="status">{t.empty}</p>)}
  </section>;
}
