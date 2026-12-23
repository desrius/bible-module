import { describe, expect, it } from "vitest";
import { chapterResults, referenceResult } from "../src/web/Search";
import type { Book, Chapter } from "../src/shared/types";

const books: Book[] = [{ id: "JHN", name: "John", numberOfChapters: 21 }];
const chapter: Chapter = { number: 1, content: [
  { type: "verse", number: 1, content: ["In the ", { text: "beginning" }, " was the Word."] },
  { type: "verse", number: 2, content: ["He was with God."] }
], footnotes: [] };

describe("Bible search", () => {
  it("recognizes canonical and translated book references within chapter bounds", () => {
    expect(referenceResult("JHN 1:2", books)?.passage).toBe("JHN.1.2");
    expect(referenceResult("john 1", books)?.passage).toBe("JHN.1");
    expect(referenceResult("John 22", books)).toBeNull();
  });
  it("matches cached verse text and retains verse boundaries", () => {
    expect(chapterResults("BEGINNING", books[0], chapter)).toEqual([
      { passage: "JHN.1.1", label: "John 1:1", text: "In the beginning was the Word." }
    ]);
  });
});
