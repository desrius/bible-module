import { z } from "zod";
import { bookSchema, chapterSchema, translationSchema, type Book, type Chapter, type Translation } from "../shared/types";

const BASE = "https://bible.helloao.org/api";
const reviewed = {
  eng_web: "https://ebible.org/bible/details.php?id=eng-web",
  deu_l12: "https://ebible.org/details.php?all=1&id=deu1912"
} as const;
type TranslationId = keyof typeof reviewed;

export interface BibleProvider {
  listTranslations(): Promise<Translation[]>;
  listBooks(translation: string): Promise<Book[]>;
  getChapter(translation: string, book: string, chapter: number): Promise<Chapter>;
}

export class ProviderError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

function assertTranslation(id: string): asserts id is TranslationId {
  if (!Object.hasOwn(reviewed, id)) throw new ProviderError("Translation not available", 404);
}

export class FreeUseBibleApiProvider implements BibleProvider {
  constructor(private readonly request: typeof fetch = (input, init) => fetch(input, init)) {}

  private async get(path: string): Promise<unknown> {
    let response: Response;
    try {
      response = await this.request(`${BASE}/${path}`, { signal: AbortSignal.timeout(8000) });
    } catch (error) {
      console.error("Bible provider request failed", error);
      throw new ProviderError("Bible provider unavailable", 503);
    }
    if (!response.ok) throw new ProviderError("Bible provider unavailable", response.status === 404 ? 404 : 503);
    try {
      return await response.json();
    } catch (error) {
      console.error("Invalid Bible provider JSON", error);
      throw new ProviderError("Invalid Bible provider response", 502);
    }
  }

  async listTranslations(): Promise<Translation[]> {
    const data = z.object({ translations: z.array(z.unknown()) }).parse(await this.get("available_translations.json"));
    return data.translations.flatMap((entry) => {
      const parsed = translationSchema.safeParse(entry);
      if (!parsed.success || !Object.hasOwn(reviewed, parsed.data.id)) return [];
      const id = parsed.data.id as TranslationId;
      return [{ ...parsed.data, licenseUrl: reviewed[id] }];
    });
  }

  private async checkTranslation(id: string): Promise<void> {
    assertTranslation(id);
    const translations = await this.listTranslations();
    if (!translations.some((translation) => translation.id === id)) {
      throw new ProviderError("Translation is not currently approved", 503);
    }
  }

  async listBooks(translation: string): Promise<Book[]> {
    await this.checkTranslation(translation);
    return z.object({ books: z.array(bookSchema) }).parse(await this.get(`${translation}/books.json`)).books;
  }

  async getChapter(translation: string, book: string, chapter: number): Promise<Chapter> {
    assertTranslation(translation);
    if (!/^[A-Z0-9]{3}$/.test(book) || !Number.isSafeInteger(chapter) || chapter < 1 || chapter > 200) {
      throw new ProviderError("Invalid passage", 400);
    }
    await this.checkTranslation(translation);
    return z.object({ chapter: chapterSchema }).parse(await this.get(`${translation}/${book}/${chapter}.json`)).chapter;
  }
}
