import { HomeLink } from "@desrius/app-shell";
import { apps } from "@desrius/platform-client";
import type { AuthSession } from "@desrius/auth-client";
import { useCallback, useEffect, useState } from "react";
import type { Book, Chapter, Fragment, Translation } from "../shared/types";
import { auth, userApi } from "./api";
import { offlineReview, readOffline, removeOffline, saveOffline, syncOffline } from "./offline";
import { Personal, type Card, type Locale, type PersonalTab, type UserData } from "./Personal";
import { Search } from "./Search";

const messages = {
  de: { title: "Bibel", intro: "Ein ruhiger Ort zum Lesen.", translation: "Übersetzung", book: "Buch", chapter: "Kapitel", language: "Sprache", loading: "Wird geladen …", error: "Der Text ist gerade nicht verfügbar. Bitte versuche es erneut.", retry: "Erneut versuchen", previous: "Vorheriges Kapitel", next: "Nächstes Kapitel", notes: "Anmerkungen", source: "Gemeinfrei. Quelle und Lizenz", switcher: "App wechseln", unavailable: "Dieses Buch oder Kapitel ist in der Übersetzung nicht verfügbar.", notice: "Die Lutherbibel 1912 verwendet historische Sprache." },
  en: { title: "Bible", intro: "A quiet place to read.", translation: "Translation", book: "Book", chapter: "Chapter", language: "Language", loading: "Loading …", error: "The text is temporarily unavailable. Please try again.", retry: "Try again", previous: "Previous chapter", next: "Next chapter", notes: "Footnotes", source: "Public domain. Source and license", switcher: "Switch app", unavailable: "This book or chapter is not available in this translation.", notice: "The Luther Bible 1912 uses historical language." },
  lt: { title: "Biblija", intro: "Rami vieta skaityti.", translation: "Vertimas", book: "Knyga", chapter: "Skyrius", language: "Kalba", loading: "Įkeliama …", error: "Tekstas laikinai nepasiekiamas. Bandykite dar kartą.", retry: "Bandyti dar kartą", previous: "Ankstesnis skyrius", next: "Kitas skyrius", notes: "Išnašos", source: "Viešoji nuosavybė. Šaltinis ir licencija", switcher: "Keisti programą", unavailable: "Šios knygos arba skyriaus vertime nėra.", notice: "1912 m. Liuterio Biblijoje vartojama istorinė kalba." }
} as const;
const offlineLabels = {
  de: { offline: "Offline: nur zwischengespeicherte Inhalte sind verfügbar.", reconnect: "Verbindung erneut prüfen", enable: "Offline-Nutzung aktivieren", enabled: "Offline-Daten aktualisieren", disable: "Offline-Daten entfernen", consent: "Persönliche Notizen, Fortschritt und fällige Lernkarten werden unverschlüsselt auf diesem Gerät gespeichert. Auf gemeinsam genutzten Geräten können andere darauf zugreifen. Fortfahren?", pending: "Nicht synchronisierte Bewertungen", discard: "Lokale Bewertungen verwerfen", discardConfirm: "Nicht synchronisierte Bewertungen endgültig verwerfen?", signoutConfirm: "Nicht synchronisierte Bewertungen und lokale Daten beim Abmelden löschen?", syncError: "Synchronisierung fehlgeschlagen. Lokale Bewertungen bleiben erhalten; exportiere sie oder verwerfe sie bewusst.", exportLocal: "Lokale Daten exportieren", waiting: "Offline-Daten werden vorbereitet …" },
  en: { offline: "Offline: only cached content is available.", reconnect: "Check connection again", enable: "Enable offline use", enabled: "Update offline data", disable: "Remove offline data", consent: "Personal notes, progress and due cards will be stored unencrypted on this device. Other people using it can access them. Continue?", pending: "Unsynchronized reviews", discard: "Discard local reviews", discardConfirm: "Permanently discard unsynchronized reviews?", signoutConfirm: "Delete unsynchronized reviews and local data when signing out?", syncError: "Synchronization failed. Local reviews are preserved; export them or explicitly discard them.", exportLocal: "Export local data", waiting: "Preparing offline data …" },
  lt: { offline: "Neprisijungta: prieinamas tik išsaugotas turinys.", reconnect: "Tikrinti ryšį dar kartą", enable: "Įjungti darbą neprisijungus", enabled: "Atnaujinti duomenis neprisijungus", disable: "Pašalinti vietinius duomenis", consent: "Asmeninės pastabos, pažanga ir kortelės bus saugomos nešifruotos šiame įrenginyje. Kiti jo naudotojai galės jas pasiekti. Tęsti?", pending: "Nesinchronizuoti kartojimai", discard: "Atsisakyti vietinių kartojimų", discardConfirm: "Visam laikui atsisakyti nesinchronizuotų kartojimų?", signoutConfirm: "Atsijungiant ištrinti nesinchronizuotus kartojimus ir vietinius duomenis?", syncError: "Sinchronizuoti nepavyko. Vietiniai kartojimai išsaugoti; eksportuokite juos arba sąmoningai ištrinkite.", exportLocal: "Eksportuoti vietinius duomenis", waiting: "Ruošiami duomenys neprisijungus …" }
} as const;
const navigation = {
  de: { reader: "Bibel", today: "Heute", plans: "Lesepläne", memory: "Lernen", library: "Bibliothek", signIn: "Anmelden", signOut: "Abmelden", login: "Melde dich an, um persönliche Daten zu speichern.", bookmark: "Merken", learn: "Lernen", saveError: "Speichern fehlgeschlagen", accountError: "Konto konnte nicht geprüft werden." },
  en: { reader: "Bible", today: "Today", plans: "Plans", memory: "Memorize", library: "Library", signIn: "Sign in", signOut: "Sign out", login: "Sign in to save your personal data.", bookmark: "Bookmark", learn: "Learn", saveError: "Could not save", accountError: "Could not check your account." },
  lt: { reader: "Biblija", today: "Šiandien", plans: "Planai", memory: "Mokytis", library: "Biblioteka", signIn: "Prisijungti", signOut: "Atsijungti", login: "Prisijunkite, kad išsaugotumėte savo duomenis.", bookmark: "Išsaugoti", learn: "Mokytis", saveError: "Nepavyko išsaugoti", accountError: "Nepavyko patikrinti paskyros." }
} as const;
type Tab = "reader" | PersonalTab;

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json() as Promise<T>;
}

function fragments(parts: Fragment[], notesLabel: string) {
  return parts.map((part, i) => {
    if (typeof part === "string") return part;
    if (part.text !== undefined) return part.poem ? <span className={`poem poem-${Math.min(part.poem, 3)}`} key={i}>{part.text}</span> : part.text;
    if (part.noteId !== undefined) return <a key={i} href={`#note-${part.noteId}`} aria-label={`${notesLabel} ${part.noteId}`}>*</a>;
    if (part.heading !== undefined) return <strong className="inline-heading" key={i}>{part.heading}</strong>;
    if (part.lineBreak) return <br key={i} />;
    return null;
  });
}

export function App() {
  const params = new URLSearchParams(window.location.search);
  const linkedBook = params.get("book");
  const linkedChapter = Number(params.get("chapter"));
  const linkedVerse = Number(params.get("verse"));
  const [locale, setLocale] = useState<Locale>("de");
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [translationId, setTranslationId] = useState("deu_l12");
  const [books, setBooks] = useState<Book[]>([]);
  const [bookId, setBookId] = useState(linkedBook && /^[A-Z0-9]{3}$/.test(linkedBook) ? linkedBook : "JHN");
  const [chapterNumber, setChapterNumber] = useState(Number.isInteger(linkedChapter) && linkedChapter > 0 && linkedChapter <= 200 ? linkedChapter : 1);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [tab, setTab] = useState<Tab>("reader");
  const [session, setSession] = useState<AuthSession | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [accountError, setAccountError] = useState("");
  const [online, setOnline] = useState(navigator.onLine);
  const [offlineOwner, setOfflineOwner] = useState<string | null>(null);
  const [offlineEnabled, setOfflineEnabled] = useState(false);
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [pending, setPending] = useState(0);
  const [syncBlocked, setSyncBlocked] = useState(false);
  const [target, setTarget] = useState<{ book: string; chapter: number; verse: number } | null>(
    linkedBook && linkedChapter > 0 && linkedVerse > 0 ? { book: linkedBook, chapter: linkedChapter, verse: linkedVerse } : null
  );
  const t = messages[locale];
  const nav = navigation[locale];
  const off = offlineLabels[locale];
  const translation = translations.find((item) => item.id === translationId);
  const book = books.find((item) => item.id === bookId);

  useEffect(() => { document.documentElement.lang = locale; }, [locale]);

  const refreshUser = useCallback(async () => {
    if (!online) {
      const snapshot = await readOffline();
      if (!snapshot || snapshot.ownerId !== (session?.user.id ?? offlineOwner)) throw new Error("Offline data unavailable");
      setPending(snapshot.reviews.length);
      setUserData(snapshot.data);
      return;
    }
    const data = await userApi<UserData>("GET", "/api/user/data");
    setUserData(data);
    if (offlineEnabled && session) {
      try { await saveOffline(session.user.id, data); }
      catch (reason) {
        console.error(reason);
        const snapshot = await readOffline();
        if (snapshot?.reviews.length) { setPending(snapshot.reviews.length); setSyncBlocked(true); }
        else { await removeOffline(); setOfflineEnabled(false); }
        setAccountError(reason instanceof Error ? reason.message : "Offline cache failed");
      }
    }
  }, [online, session, offlineOwner, offlineEnabled]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const snapshot = await readOffline();
      if (!online) {
        if (active && snapshot) {
          setOfflineOwner(snapshot.ownerId);
          setOfflineEnabled(true);
          setPending(snapshot.reviews.length);
          setUserData(snapshot.data);
        }
        return;
      }
      const value = await auth.session();
      if (!active) return;
      setSession(value);
      setOfflineOwner(null);
      if (value) {
        if (snapshot?.ownerId === value.user.id) {
          setOfflineEnabled(true);
          setPending(snapshot.reviews.length);
          if (snapshot.reviews.length) setSyncBlocked(true);
          try { await syncOffline(value.user.id); }
          catch (reason) {
            console.error(reason);
            if (active) {
              const remaining = await readOffline();
              setPending(remaining?.reviews.length ?? 0);
              setUserData(remaining?.data ?? null);
              setSyncBlocked(true);
            }
            return;
          }
        } else setOfflineEnabled(false);
        const data = await userApi<UserData>("GET", "/api/user/data");
        if (active) { setUserData(data); setPending(0); setSyncBlocked(false); }
        if (snapshot?.ownerId === value.user.id) await saveOffline(value.user.id, data);
      } else if (active) setUserData(null);
    })().catch(async (reason: unknown) => {
      console.error(reason);
      if (!active) return;
      if (reason instanceof TypeError) {
        const snapshot = await readOffline();
        if (snapshot && active) {
          setOfflineOwner(snapshot.ownerId);
          setOfflineEnabled(true);
          setPending(snapshot.reviews.length);
          setUserData(snapshot.data);
          setOnline(false);
          return;
        }
      }
      setAccountError("account");
    });
    return () => { active = false; };
  }, [online]);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);

  useEffect(() => {
    if (tab === "reader" && chapter && target && bookId === target.book && chapterNumber === target.chapter && chapter.number === target.chapter) {
      const element = document.getElementById(`verse-${target.verse}`);
      if (element) { element.scrollIntoView(); setTarget(null); }
    }
  }, [chapter, target, bookId, chapterNumber, tab]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setChapter(null);
    setBooks([]);
    void Promise.all([
      get<Translation[]>("/api/translations", controller.signal),
      get<Book[]>(`/api/translations/${translationId}/books`, controller.signal)
    ]).then(([available, nextBooks]) => {
      setTranslations(available);
      setBooks(nextBooks);
      setLoading(false);
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) {
        console.error(reason);
        setError(true);
        setLoading(false);
      }
    });
    return () => controller.abort();
  }, [translationId, retry]);

  useEffect(() => {
    if (!book || chapterNumber > book.numberOfChapters) return;
    const controller = new AbortController();
    setChapter(null);
    setLoading(true);
    setError(false);
    void get<Chapter>(`/api/translations/${translationId}/books/${bookId}/${chapterNumber}`, controller.signal)
      .then(setChapter)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          console.error(reason);
          setError(true);
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [translationId, bookId, chapterNumber, books, retry]);

  function openPassage(passage: string, selectedTranslation?: string) {
    const [nextBook, nextChapter, nextVerse] = passage.split(".");
    if (selectedTranslation) setTranslationId(selectedTranslation);
    setBookId(nextBook);
    setChapterNumber(Number(nextChapter));
    if (nextVerse) setTarget({ book: nextBook, chapter: Number(nextChapter), verse: Number(nextVerse.split("-")[0]) });
    setTab("reader");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  async function saveVerse(verse: number, kind: "bookmark" | "learn") {
    if (!online || syncBlocked) { setAccountError(off.syncError); return; }
    if (!session) { location.assign(auth.loginUrl()); return; }
    const passage = `${bookId}.${chapterNumber}.${verse}`;
    setAccountError("");
    try {
      if (kind === "learn") await userApi("POST", "/api/user/cards", { passage, translationId });
      else {
        const existing = userData?.annotations.find((item) => item.passage === passage);
        await userApi("PUT", "/api/user/annotations", { passage, bookmarked: true, note: existing?.note ?? "" });
      }
      await refreshUser();
    } catch (reason) {
      console.error(reason);
      setAccountError(`${nav.saveError}: ${reason instanceof Error ? reason.message : ""}`);
    }
  }

  async function reviewCard(card: Card, rating: 1 | 2 | 3 | 4, mode: "recall" | "typed" | "cloze") {
    if (!online) {
      const owner = session?.user.id ?? offlineOwner;
      if (!owner) throw new Error("Offline identity unavailable");
      await offlineReview(owner, card.id, card.version, rating, mode);
    } else {
      await userApi("POST", `/api/user/cards/${card.id}/reviews`, { version: card.version, rating, mode });
    }
  }

  async function enableOffline() {
    if (!session || !userData || !online || syncBlocked) return;
    if (!offlineEnabled && !confirm(off.consent)) return;
    setOfflineBusy(true);
    try { await saveOffline(session.user.id, userData); setOfflineEnabled(true); setAccountError(""); }
    catch (reason) { console.error(reason); setAccountError(reason instanceof Error ? reason.message : off.syncError); }
    finally { setOfflineBusy(false); }
  }

  async function discardOffline() {
    const snapshot = await readOffline();
    if (snapshot?.reviews.length && !confirm(off.discardConfirm)) return;
    await removeOffline();
    setOfflineEnabled(false);
    setPending(0);
    setSyncBlocked(false);
    if (online && session) setUserData(await userApi<UserData>("GET", "/api/user/data"));
    else { setOfflineOwner(null); setUserData(null); }
  }

  async function signOut() {
    const snapshot = await readOffline();
    if (snapshot?.reviews.length && !confirm(off.signoutConfirm)) return;
    await auth.signOut();
    await removeOffline();
    location.reload();
  }

  async function exportOffline() {
    const snapshot = await readOffline();
    if (!snapshot) throw new Error("Offline data unavailable");
    const url = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = "imantas-bible-offline.json"; link.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="imantas-app-shell">
      <header className="imantas-app-header">
        <HomeLink />
        <strong>{t.title}</strong>
        <label className="imantas-app-switcher">
          <span className="imantas-sr-only">{t.switcher}</span>
          <select aria-label={t.switcher} value="" onChange={(event) => {
            const target = apps.find((item) => item.id === event.target.value);
            if (target) window.location.assign(target.url);
          }}>
            <option value="">{t.title}</option>
            {apps.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
          </select>
        </label>
        {session ? <button disabled={!online} onClick={() => void signOut().catch((reason: unknown) => { console.error(reason); setAccountError(nav.accountError); })}>{nav.signOut}</button> : online && <a href={auth.loginUrl()}>{nav.signIn}</a>}
      </header>
      <main className="reader">
        <div className="intro"><div><p className="eyebrow">IMANTAS</p><h1>{t.title}</h1><p>{t.intro}</p></div>
          <label>{t.language}<select value={locale} onChange={(e) => setLocale(e.target.value as Locale)}><option value="de">Deutsch</option><option value="en">English</option><option value="lt">Lietuvių</option></select></label>
        </div>
        <nav className="tabs" aria-label={t.title}>
          {(["today", "reader", "plans", "memory", "library"] as const).map((item) => <button key={item} type="button" aria-current={tab === item ? "page" : undefined} onClick={() => setTab(item)}>{nav[item]}</button>)}
        </nav>
        {accountError && <p role="alert" className="error">{accountError === "account" ? nav.accountError : accountError}</p>}
        {!online && <p role="status">{off.offline} <button onClick={() => setOnline(true)}>{off.reconnect}</button></p>}
        {syncBlocked && <p role="alert" className="error">{off.syncError}</p>}
        {(session || offlineOwner) && <div className="row">
          {online && session && <button disabled={offlineBusy || syncBlocked} onClick={() => void enableOffline()}>{offlineBusy ? off.waiting : offlineEnabled ? off.enabled : off.enable}</button>}
          {offlineEnabled && <button disabled={offlineBusy} onClick={() => void discardOffline().catch((reason: unknown) => { console.error(reason); setAccountError(off.syncError); })}>{syncBlocked ? off.discard : off.disable}</button>}
          {pending > 0 && <><span>{off.pending}: {pending}</span><button onClick={() => void exportOffline().catch((reason: unknown) => { console.error(reason); setAccountError(off.syncError); })}>{off.exportLocal}</button></>}
        </div>}
        {tab !== "reader" && (!(session || offlineOwner) ? <p>{nav.login} {online && <a href={auth.loginUrl()}>{nav.signIn}</a>}</p> : !userData ? <p>{t.loading}</p> : <Personal tab={tab} locale={locale} data={userData} books={books} translationId={translationId} offline={!online} syncBlocked={syncBlocked} reviewCard={reviewCard} refresh={refreshUser} setTab={setTab} openPassage={openPassage} />)}
        {tab === "reader" && <>
        <Search locale={locale} books={books} translationId={translationId} openPassage={openPassage} />
        <section className="controls" aria-label={t.title}>
          <label>{t.translation}<select value={translationId} onChange={(e) => setTranslationId(e.target.value)}>{translations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>{t.book}<select value={bookId} onChange={(e) => { setBookId(e.target.value); setChapterNumber(1); }}>{!book && <option value={bookId}>{bookId}</option>}{books.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>{t.chapter}<select value={chapterNumber} onChange={(e) => setChapterNumber(Number(e.target.value))}>{(!book || chapterNumber > book.numberOfChapters) && <option value={chapterNumber}>{chapterNumber}</option>}{Array.from({ length: book?.numberOfChapters ?? 0 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}</select></label>
        </section>
        {translation && <p className="credit"><a href={translation.licenseUrl} target="_blank" rel="noreferrer">{translation.name} — {t.source}</a>{translation.id === "deu_l12" && <> · {t.notice}</>}</p>}
        <article className="chapter" aria-live="polite">
          {loading && <p>{t.loading}</p>}
          {error && <div role="alert"><p>{t.error}</p><button onClick={() => setRetry((value) => value + 1)}>{t.retry}</button></div>}
          {!loading && !error && books.length > 0 && (!book || chapterNumber > book.numberOfChapters) && <p role="status">{t.unavailable}</p>}
          {chapter && <div lang={translation?.language === "deu" ? "de" : "en"}><h2>{book?.name} {chapter.number}</h2>
            <p><a href={`https://prayer.imantas.de/?book=${encodeURIComponent(bookId)}&chapter=${chapterNumber}`}>{locale === "de" ? "Zum Gebet hinzufügen" : locale === "lt" ? "Pridėti prie maldos" : "Add to prayer"}</a></p>
            {chapter.content.map((item, index) => {
              if (item.type === "verse") return <div className="verse-row" id={`verse-${item.number}`} key={index}><p className="verse"><sup>{item.number}</sup> {fragments(item.content, t.notes)}</p><details className="verse-actions"><summary aria-label={`${book?.name} ${chapter.number}:${item.number}`}>···</summary><button onClick={() => void saveVerse(item.number, "bookmark")}>{nav.bookmark}</button><button onClick={() => void saveVerse(item.number, "learn")}>{nav.learn}</button></details></div>;
              if (item.type === "line_break") return <div key={index} className="paragraph-break" />;
              if (item.type === "heading") return <h3 key={index}>{item.content.join(" ")}</h3>;
              return <p className="subtitle" key={index}>{fragments(item.content, t.notes)}</p>;
            })}
            {chapter.footnotes.length > 0 && <section className="footnotes"><h3>{t.notes}</h3>{chapter.footnotes.map((note) => <p id={`note-${note.noteId}`} key={note.noteId}><sup>{note.reference?.verse}</sup> {note.text}</p>)}</section>}
          </div>}
        </article>
        <nav className="paging" aria-label={t.chapter}><button disabled={!book || chapterNumber <= 1} onClick={() => setChapterNumber((value) => value - 1)}>{t.previous}</button><button disabled={!book || chapterNumber >= book.numberOfChapters} onClick={() => setChapterNumber((value) => value + 1)}>{t.next}</button></nav>
        </>}
      </main>
    </div>
  );
}
