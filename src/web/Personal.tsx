import { useEffect, useMemo, useState } from "react";
import { generateSchedule, plans } from "../shared/plans";
import { memorySeed } from "../shared/memory-seed";
import { reviewQueue, type RecentReview } from "../shared/review-queue";
import type { Book, Chapter } from "../shared/types";
import { userApi } from "./api";

export type Locale = "de" | "en" | "lt";
export type PersonalTab = "today" | "plans" | "memory" | "library";
type Enrollment = { id: string; plan_id: string; start_date: string; timezone: string; status: string; schedule_json: string };
type Completion = { enrollment_id: string; day: number; passage: string };
type Annotation = { passage: string; bookmarked: number; note: string };
export type Card = { id: string; passage: string; translation_id: string; due_at: string; suspended: number; version: number; state_json: string };
export type UserData = { enrollments: Enrollment[]; completions: Completion[]; annotations: Annotation[]; cards: Card[]; recentReviews: RecentReview[] };

const text = {
  de: { today: "Heute", plans: "Lesepläne", memory: "Auswendiglernen", library: "Bibliothek", active: "Aktiver Plan", noPlan: "Noch kein aktiver Plan.", discover: "Pläne entdecken", due: "Fällige Karten", nothingDue: "Heute ist nichts fällig.", startReview: "Übung starten", category: "Kategorie", whole: "Ganze Bibel", ot: "Altes Testament", nt: "Neues Testament", all: "Alle", days: "Tage", chapters: "Kapitel pro Tag (ungefähr)", preview: "Erste sieben Tage", enroll: "Plan beginnen", startDate: "Startdatum", pause: "Pausieren", resume: "Fortsetzen", archive: "Archivieren", day: "Tag", previous: "Zurück", next: "Weiter", noCards: "Wähle im Bibelleser einen Vers zum Lernen aus.", show: "Antwort anzeigen", recall: "Vers zuerst erinnern, dann aufdecken.", typed: "Getippte Antwort", cloze: "Lückentext", full: "Freie Erinnerung", answer: "Deine Antwort", match: "Die Wörter stimmen überein.", mismatch: "Vergleiche deine Antwort mit dem Text.", rate: "Wie gut konntest du dich erinnern?", again: "Nochmal", hard: "Schwer", good: "Gut", easy: "Leicht", context: "Kapitel im Zusammenhang lesen", suspend: "Pausieren", unsuspend: "Fortsetzen", reset: "Zurücksetzen", remove: "Entfernen", translation: "Lernübersetzung", saved: "Gespeicherte Stellen", empty: "Noch keine gespeicherten Stellen.", bookmark: "Lesezeichen", note: "Notiz", save: "Speichern", export: "Meine Daten exportieren", deleteAll: "Alle meine Bibeldaten löschen", confirmDelete: "Alle Lesepläne, Notizen und Lernkarten unwiderruflich löschen?", error: "Aktion fehlgeschlagen", loading: "Wird geladen …", notStarted: "Dieser Plan hat noch nicht begonnen.", paused: "Pausierte Pläne", read: "Lesen", complete: "Gelesen", login: "Melde dich an, um deine Daten zu speichern.", open: "Öffnen", resetConfirm: "Diese Karte zurücksetzen? Der bisherige Lernstand wird gelöscht.", deleteConfirm: "Diese Karte und ihre Bewertungen löschen?" },
  en: { today: "Today", plans: "Reading plans", memory: "Memorize", library: "Library", active: "Active plan", noPlan: "No active plan yet.", discover: "Explore plans", due: "Due cards", nothingDue: "Nothing is due today.", startReview: "Start reviewing", category: "Category", whole: "Whole Bible", ot: "Old Testament", nt: "New Testament", all: "All", days: "days", chapters: "chapters per day (approx.)", preview: "First seven days", enroll: "Start plan", startDate: "Start date", pause: "Pause", resume: "Resume", archive: "Archive", day: "Day", previous: "Previous", next: "Next", noCards: "Choose a verse in the reader to learn it.", show: "Reveal answer", recall: "Recall the passage before revealing it.", typed: "Typed recall", cloze: "Cloze", full: "Free recall", answer: "Your answer", match: "The words match.", mismatch: "Compare your answer with the text.", rate: "How well did you recall?", again: "Again", hard: "Hard", good: "Good", easy: "Easy", context: "Read the chapter in context", suspend: "Suspend", unsuspend: "Resume", reset: "Reset", remove: "Delete", translation: "Learning translation", saved: "Saved passages", empty: "No saved passages yet.", bookmark: "Bookmark", note: "Note", save: "Save", export: "Export my data", deleteAll: "Delete all my Bible data", confirmDelete: "Permanently delete all reading plans, notes and memory cards?", error: "Action failed", loading: "Loading …", notStarted: "This plan has not started yet.", paused: "Paused plans", read: "Read", complete: "Read", login: "Sign in to save your data.", open: "Open", resetConfirm: "Reset this card? Its current learning state will be lost.", deleteConfirm: "Delete this card and its reviews?" },
  lt: { today: "Šiandien", plans: "Skaitymo planai", memory: "Mokymasis mintinai", library: "Biblioteka", active: "Aktyvus planas", noPlan: "Aktyvaus plano dar nėra.", discover: "Rasti planą", due: "Kartotinos kortelės", nothingDue: "Šiandien kartoti nereikia.", startReview: "Pradėti kartoti", category: "Kategorija", whole: "Visa Biblija", ot: "Senasis Testamentas", nt: "Naujasis Testamentas", all: "Visi", days: "dienų", chapters: "skyriai per dieną (apytiksliai)", preview: "Pirmos septynios dienos", enroll: "Pradėti planą", startDate: "Pradžios data", pause: "Pristabdyti", resume: "Tęsti", archive: "Archyvuoti", day: "Diena", previous: "Atgal", next: "Toliau", noCards: "Pasirinkite eilutę skaityklėje.", show: "Parodyti atsakymą", recall: "Prisiminkite prieš atskleisdami atsakymą.", typed: "Rašytinis atsakymas", cloze: "Įrašykite trūkstamus žodžius", full: "Laisvas atsiminimas", answer: "Jūsų atsakymas", match: "Žodžiai sutampa.", mismatch: "Palyginkite atsakymą su tekstu.", rate: "Kaip gerai prisiminėte?", again: "Dar kartą", hard: "Sunku", good: "Gerai", easy: "Lengva", context: "Skaityti visą skyrių", suspend: "Pristabdyti", unsuspend: "Tęsti", reset: "Pradėti iš naujo", remove: "Pašalinti", translation: "Mokymosi vertimas", saved: "Išsaugotos vietos", empty: "Išsaugotų vietų nėra.", bookmark: "Žymelė", note: "Pastaba", save: "Išsaugoti", export: "Eksportuoti mano duomenis", deleteAll: "Ištrinti visus mano Biblijos duomenis", confirmDelete: "Visam laikui ištrinti visus planus, pastabas ir korteles?", error: "Veiksmas nepavyko", loading: "Įkeliama …", notStarted: "Šis planas dar neprasidėjo.", paused: "Pristabdyti planai", read: "Skaityti", complete: "Perskaityta", login: "Prisijunkite, kad išsaugotumėte duomenis.", open: "Atverti", resetConfirm: "Pradėti kortelę iš naujo? Dabartinė mokymosi būklė bus prarasta.", deleteConfirm: "Ištrinti kortelę ir jos kartojimų istoriją?" }
} as const;

const planNames: Record<string, { de: string; lt: string }> = {
  "whole-canonical-365": { de: "Ganze Bibel – kanonische Reihenfolge", lt: "Visa Biblija – kanonine tvarka" },
  "whole-180": { de: "Ganze Bibel in 180 Tagen", lt: "Visa Biblija per 180 dienų" },
  "whole-90": { de: "Ganze Bibel in 90 Tagen", lt: "Visa Biblija per 90 dienų" },
  "ot-canonical-365": { de: "Altes Testament – kanonische Reihenfolge", lt: "Senasis Testamentas – kanonine tvarka" },
  "ot-180": { de: "Altes Testament in 180 Tagen", lt: "Senasis Testamentas per 180 dienų" },
  "ot-pentateuch-40": { de: "Fünf Bücher Mose in 40 Tagen", lt: "Penkios Mozės knygos per 40 dienų" },
  "ot-history-45": { de: "Geschichtsbücher in 45 Tagen", lt: "Istorinės knygos per 45 dienas" },
  "ot-prophets-60": { de: "Propheten in 60 Tagen", lt: "Pranašų knygos per 60 dienų" },
  "ot-minor-prophets-14": { de: "Kleine Propheten in 14 Tagen", lt: "Mažieji pranašai per 14 dienų" },
  "ot-wisdom-30": { de: "Weisheitsbücher in 30 Tagen", lt: "Išminties knygos per 30 dienų" },
  "nt-canonical-180": { de: "Neues Testament – kanonische Reihenfolge", lt: "Naujasis Testamentas – kanonine tvarka" },
  "nt-90": { de: "Neues Testament in 90 Tagen", lt: "Naujasis Testamentas per 90 dienų" },
  "nt-60": { de: "Neues Testament in 60 Tagen", lt: "Naujasis Testamentas per 60 dienų" },
  "nt-30": { de: "Neues Testament in 30 Tagen", lt: "Naujasis Testamentas per 30 dienų" },
  "nt-gospels-acts-30": { de: "Evangelien und Apostelgeschichte in 30 Tagen", lt: "Evangelijos ir Apaštalų darbai per 30 dienų" },
  "nt-paul-30": { de: "Paulusbriefe in 30 Tagen", lt: "Pauliaus laiškai per 30 dienų" },
  "nt-general-14": { de: "Allgemeine Briefe in 14 Tagen", lt: "Visuotiniai laiškai per 14 dienų" },
  "nt-24-weeks": { de: "Neues Testament in 24 Wochen", lt: "Naujasis Testamentas per 24 savaites" }
};

export function todayInZone(zone: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

function dayNumber(start: string, zone: string) {
  const today = todayInZone(zone);
  return Math.floor((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1;
}

function passageParts(passage: string) {
  const [book, chapter, verse] = passage.split(".");
  return { book, chapter: Number(chapter), verse };
}

function normal(value: string) {
  return value.toLocaleLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim();
}

export function Personal({ tab, locale, data, books, translationId, offline, syncBlocked, reviewCard, refresh, setTab, openPassage }: {
  tab: PersonalTab;
  locale: Locale;
  data: UserData;
  books: Book[];
  translationId: string;
  offline: boolean;
  syncBlocked: boolean;
  reviewCard: (card: Card, rating: 1 | 2 | 3 | 4, mode: "recall" | "typed" | "cloze") => Promise<void>;
  refresh: () => Promise<void>;
  setTab: (tab: PersonalTab) => void;
  openPassage: (passage: string, translation?: string) => void;
}) {
  const t = text[locale];
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [category, setCategory] = useState("all");
  const [startDate, setStartDate] = useState(() => todayInZone(Intl.DateTimeFormat().resolvedOptions().timeZone));
  const [day, setDay] = useState(1);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [mode, setMode] = useState<"recall" | "typed" | "cloze">("recall");
  const [verseText, setVerseText] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const active = data.enrollments.find((item) => item.status === "active");
  const schedule = useMemo<string[][]>(() => active ? JSON.parse(active.schedule_json) : [], [active]);
  const currentCard = data.cards.find((card) => card.id === selectedCard);
  const queue = reviewQueue(data.cards, data.recentReviews, new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
  const due = queue.cards;
  const saved = data.annotations.filter((item) => item.bookmarked || item.note);

  useEffect(() => {
    if (!active) return;
    const limit = Math.min(schedule.length, dayNumber(active.start_date, active.timezone));
    if (limit < 1) { setDay(1); return; }
    const unfinished = schedule.findIndex((passages, index) => index < limit && passages.some((passage) =>
      !data.completions.some((item) => item.enrollment_id === active.id && item.day === index + 1 && item.passage === passage)));
    setDay(unfinished < 0 ? limit : unfinished + 1);
  }, [active?.id, active?.start_date, active?.timezone, schedule, data.completions]);

  useEffect(() => {
    if (!currentCard) { setVerseText(""); return; }
    const controller = new AbortController();
    const ref = passageParts(currentCard.passage);
    setVerseText("");
    setRevealed(false);
    setAnswer("");
    fetch(`/api/translations/${currentCard.translation_id}/books/${ref.book}/${ref.chapter}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const chapter = await response.json() as Chapter;
        const [start, end = start] = (ref.verse ?? "").split("-").map(Number);
        const parts = chapter.content.filter((item) => item.type === "verse" && item.number >= start && item.number <= end);
        if (parts.length !== end - start + 1) throw new Error("Passage unavailable");
        setVerseText(parts.flatMap((item) => item.type === "verse" ? item.content.map((part) => typeof part === "string" ? part : part.text ?? "") : []).filter(Boolean).join(" "));
      })
      .catch((reason: unknown) => { if (!controller.signal.aborted) { console.error(reason); setError(t.error); } });
    return () => controller.abort();
  }, [currentCard?.id, currentCard?.translation_id, currentCard?.passage, t.error]);

  async function action(run: () => Promise<unknown>, allowOffline = false) {
    setWorking(true);
    setError("");
    try {
      if (syncBlocked || (offline && !allowOffline)) throw new Error(locale === "de" ? "Bitte zuerst die Verbindung wiederherstellen und synchronisieren." : locale === "lt" ? "Pirmiausia prisijunkite ir sinchronizuokite." : "Reconnect and synchronize first.");
      await run();
      await refresh();
    } catch (reason) { console.error(reason); setError(`${t.error}: ${reason instanceof Error ? reason.message : ""}`); } finally { setWorking(false); }
  }

  function planName(id: string) { return (locale !== "en" && planNames[id]?.[locale]) || plans.find((plan) => plan.id === id)?.name || id; }
  function reference(passage: string) {
    const ref = passageParts(passage);
    return `${books.find((book) => book.id === ref.book)?.name ?? ref.book} ${ref.chapter}${ref.verse ? `:${ref.verse}` : ""}`;
  }
  function complete(passage: string) {
    return !!active && data.completions.some((item) => item.enrollment_id === active.id && item.day === day && item.passage === passage);
  }
  function download(value: unknown) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = "imantas-bible-data.json"; a.click(); URL.revokeObjectURL(url);
  }

  return <section className="personal">
    {error && <p role="alert" className="error">{error}</p>}
    {tab === "today" && <>
      <h2>{t.active}</h2>
      {!active ? <><p>{t.noPlan}</p><button onClick={() => setTab("plans")}>{t.discover}</button></> : <>
        <h3>{planName(active.plan_id)}</h3>
        {dayNumber(active.start_date, active.timezone) < 1 ? <p>{t.notStarted}</p> : <>
          <p>{locale === "de" ? "Fortschritt" : locale === "lt" ? "Pažanga" : "Progress"}: {data.completions.filter((item) => item.enrollment_id === active.id).length} / {schedule.flat().length}</p>
          <div className="row"><button disabled={day <= 1} onClick={() => setDay((value) => value - 1)}>{t.previous}</button><strong>{t.day} {day} / {schedule.length}</strong><button disabled={day >= schedule.length} onClick={() => setDay((value) => value + 1)}>{t.next}</button><button onClick={() => setDay(Math.max(1, Math.min(schedule.length, dayNumber(active.start_date, active.timezone))))}>{locale === "de" ? "Bei heute fortsetzen" : locale === "lt" ? "Tęsti nuo šiandien" : "Continue from today"}</button></div>
          <ul className="item-list">{schedule[day - 1]?.map((passage) => <li key={passage}><button onClick={() => openPassage(passage)}>{reference(passage)}</button><label><input type="checkbox" checked={complete(passage)} disabled={working} onChange={(event) => void action(() => userApi("PUT", `/api/user/enrollments/${active.id}/completion`, { day, passage, completed: event.target.checked }))} /> {t.complete}</label></li>)}</ul>
        </>}
        <div className="row"><button disabled={working} onClick={() => void action(() => userApi("PATCH", `/api/user/enrollments/${active.id}`, { status: "paused" }))}>{t.pause}</button><button disabled={working} onClick={() => void action(() => userApi("PATCH", `/api/user/enrollments/${active.id}`, { status: "archived" }))}>{t.archive}</button></div>
      </>}
      <h2>{t.due}: {due.length}</h2>
      {due.length ? <button onClick={() => { setSelectedCard(due[0].id); setTab("memory"); }}>{t.startReview}</button> : <p>{t.nothingDue}</p>}
      <p>{locale === "de" ? "Heute geübt" : locale === "lt" ? "Šiandien kartota" : "Reviewed today"}: {queue.reviewedToday} · {locale === "de" ? "Fällige Wiederholungen" : locale === "lt" ? "Kartotinos kortelės" : "Due reviews"}: {queue.reviewsDue}</p>
    </>}
    {tab === "plans" && <>
      <h2>{t.plans}</h2>
      {data.enrollments.some((item) => item.status === "paused") && <><h3>{t.paused}</h3>{data.enrollments.filter((item) => item.status === "paused").map((item) => <div className="row" key={item.id}><span>{planName(item.plan_id)}</span><button disabled={working} onClick={() => void action(() => userApi("PATCH", `/api/user/enrollments/${item.id}`, { status: "active" }))}>{t.resume}</button><button disabled={working} onClick={() => void action(() => userApi("PATCH", `/api/user/enrollments/${item.id}`, { status: "archived" }))}>{t.archive}</button></div>)}</>}
      <div className="row"><label>{t.category}<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">{t.all}</option><option value="whole">{t.whole}</option><option value="ot">{t.ot}</option><option value="nt">{t.nt}</option></select></label><label>{t.startDate}<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label></div>
      <div className="plan-list">{plans.filter((plan) => category === "all" || plan.category === category).map((plan) => {
        const available = plan.books.every((id) => books.some((book) => book.id === id));
        const enough = plan.books.reduce((sum, id) => sum + (books.find((book) => book.id === id)?.numberOfChapters ?? 0), 0) >= plan.days;
        const preview = available && enough ? generateSchedule(plan, books) : [];
        const average = preview.length ? (preview.flat().length / preview.length).toFixed(1) : "—";
        return <article className="plan-card" key={plan.id}><h3>{planName(plan.id)}</h3><p>{t[plan.category]} · {plan.days} {t.days} · {average} {t.chapters}</p>
          <details><summary>{t.preview}</summary><ol>{preview.slice(0, 7).map((passages, i) => <li key={i}>{passages.map(reference).join(", ")}</li>)}</ol></details>
          <button disabled={working || !preview.length} onClick={() => void action(async () => { await userApi("POST", "/api/user/enrollments", { planId: plan.id, startDate, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }); setTab("today"); })}>{t.enroll}</button></article>;
      })}</div>
    </>}
    {tab === "memory" && <>
      <h2>{t.memory}</h2>
      {!data.cards.length && <p>{t.noCards}</p>}
      {currentCard && <div className="review"><h3>{reference(currentCard.passage)}</h3><p>{t.translation}: {currentCard.translation_id}</p>
        <label>{t.memory}<select value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}><option value="recall">{t.full}</option><option value="typed">{t.typed}</option><option value="cloze">{t.cloze}</option></select></label>
        <p>{t.recall}</p>
        {mode === "cloze" && verseText && !revealed && <p>{verseText.split(/\s+/).map((word, index) => index % 4 === 3 ? "____" : word).join(" ")}</p>}
        {mode === "typed" && <label>{t.answer}<textarea value={answer} onChange={(event) => setAnswer(event.target.value)} /></label>}
        {!revealed ? <button disabled={!verseText} onClick={() => setRevealed(true)}>{t.show}</button> : <><p className="verse">{verseText}</p>{mode === "typed" && <p>{normal(answer) === normal(verseText) ? t.match : t.mismatch}</p>}<p>{t.rate}</p><div className="row">{([t.again, t.hard, t.good, t.easy] as const).map((label, index) => <button key={label} disabled={working} onClick={() => void action(async () => { const rating = ([1, 2, 3, 4] as const)[index]; await reviewCard(currentCard, rating, mode); setSelectedCard(null); }, true)}>{label}</button>)}</div></>}
        <button onClick={() => openPassage(currentCard.passage, currentCard.translation_id)}>{t.context}</button>
      </div>}
      <ul className="item-list">{data.cards.map((card) => <li key={card.id}><div><strong>{reference(card.passage)}</strong><small>{card.translation_id} · {new Date(card.due_at).toLocaleString(locale)}</small></div><div className="row">
        {!card.suspended && <button onClick={() => setSelectedCard(card.id)}>{t.open}</button>}
        <button disabled={working} onClick={() => void action(() => userApi("PATCH", `/api/user/cards/${card.id}`, { version: card.version, suspended: !card.suspended }))}>{card.suspended ? t.unsuspend : t.suspend}</button>
        <button disabled={working} onClick={() => { if (confirm(t.resetConfirm)) void action(() => userApi("PATCH", `/api/user/cards/${card.id}`, { version: card.version, reset: true })); }}>{t.reset}</button>
        <button disabled={working} onClick={() => { if (confirm(t.deleteConfirm)) void action(() => userApi("DELETE", `/api/user/cards/${card.id}`)); }}>{t.remove}</button></div></li>)}</ul>
      <details className="plan-card"><summary>{locale === "de" ? "Vorschläge (80 Stellen)" : locale === "lt" ? "Siūlomos vietos (80)" : "Suggested passages (80)"}</summary><p>{locale === "de" ? "Eine redaktionelle Auswahl, keine allgemeingültige Rangliste." : locale === "lt" ? "Redakcinė atranka, o ne visuotinis reitingas." : "An editorial selection, not a universal ranking."}</p>
        <ul className="item-list">{memorySeed.map((passage) => <li key={passage}><span>{reference(passage)}</span><div className="row"><button onClick={() => openPassage(passage)}>{t.context}</button><button disabled={working || data.cards.some((card) => card.passage === passage)} onClick={() => void action(() => userApi("POST", "/api/user/cards", { passage, translationId }))}>{t.enroll}</button></div></li>)}</ul>
      </details>
    </>}
    {tab === "library" && <>
      <h2>{t.saved}</h2>{!saved.length && <p>{t.empty}</p>}
      {saved.map((item) => <article className="plan-card" key={item.passage}><button onClick={() => openPassage(item.passage)}>{reference(item.passage)}</button><label><input type="checkbox" checked={!!item.bookmarked} onChange={(event) => void action(() => userApi("PUT", "/api/user/annotations", { passage: item.passage, bookmarked: event.target.checked, note: noteDrafts[item.passage] ?? item.note }))} /> {t.bookmark}</label>
        <label>{t.note}<textarea value={noteDrafts[item.passage] ?? item.note} onChange={(event) => setNoteDrafts((value) => ({ ...value, [item.passage]: event.target.value }))} /></label>
        <button disabled={working} onClick={() => void action(() => userApi("PUT", "/api/user/annotations", { passage: item.passage, bookmarked: !!item.bookmarked, note: noteDrafts[item.passage] ?? item.note }))}>{t.save}</button></article>)}
      <div className="row"><button disabled={working} onClick={() => void action(async () => download(await userApi("GET", "/api/user/export")))}>{t.export}</button><button disabled={working} onClick={() => { if (confirm(t.confirmDelete)) void action(() => userApi("DELETE", "/api/user/data")); }}>{t.deleteAll}</button></div>
    </>}
  </section>;
}
