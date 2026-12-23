import { describe, expect, it, vi } from "vitest";
import { FreeUseBibleApiProvider, ProviderError } from "../src/worker/provider";

const catalog = { translations: [
  { id: "eng_web", name: "WEB", language: "eng", numberOfBooks: 66, license: { publicDomain: true } },
  { id: "deu_l12", name: "Luther", language: "deu", numberOfBooks: 66, license: { publicDomain: false } },
  { id: "unknown", name: "Unknown", language: "eng", numberOfBooks: 66, license: { publicDomain: true } }
] };
const mockFetch = (responses: unknown[]) => vi.fn(async () => Response.json(responses.shift()));

describe("reviewed Bible provider", () => {
  it("only enables reviewed translations with current public-domain metadata", async () => {
    const provider = new FreeUseBibleApiProvider(mockFetch([catalog]) as typeof fetch);
    expect((await provider.listTranslations()).map((item) => item.id)).toEqual(["eng_web"]);
  });

  it("does not fetch unreviewed translations or invalid references", async () => {
    const request = mockFetch([]);
    const provider = new FreeUseBibleApiProvider(request as typeof fetch);
    await expect(provider.getChapter("unknown", "JHN", 3)).rejects.toBeInstanceOf(ProviderError);
    await expect(provider.getChapter("eng_web", "../", 3)).rejects.toBeInstanceOf(ProviderError);
    expect(request).not.toHaveBeenCalled();
  });

  it("rejects a reviewed translation whose live license changed", async () => {
    const provider = new FreeUseBibleApiProvider(mockFetch([catalog]) as typeof fetch);
    await expect(provider.getChapter("deu_l12", "JHN", 3)).rejects.toMatchObject({ status: 503 });
  });

  it("returns structured chapter content and notes", async () => {
    const provider = new FreeUseBibleApiProvider(mockFetch([catalog, { chapter: { number: 3, content: [{ type: "verse", number: 1, content: ["text", { noteId: 1 }] }], footnotes: [{ noteId: 1, text: "note" }] } }]) as typeof fetch);
    const chapter = await provider.getChapter("eng_web", "JHN", 3);
    expect(chapter.content[0]).toMatchObject({ type: "verse", number: 1 });
    expect(chapter.footnotes[0].text).toBe("note");
  });

  it("preserves headings, poetry and inline breaks", async () => {
    const content = [
      { type: "heading", content: ["A heading"] },
      { type: "hebrew_subtitle", content: ["A subtitle"] },
      { type: "verse", number: 1, content: [{ text: "A line", poem: 2 }, { lineBreak: true }, { heading: "A cue" }] }
    ];
    const provider = new FreeUseBibleApiProvider(mockFetch([catalog, { chapter: { number: 1, content, footnotes: [] } }]) as typeof fetch);
    expect((await provider.getChapter("eng_web", "PSA", 1)).content).toEqual(content);
  });
});
