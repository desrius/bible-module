import { describe, expect, it } from "vitest";
import { generateSchedule, plans } from "../src/shared/plans";
import type { Book } from "../src/shared/types";

describe("reading plans", () => {
  it("partitions chapters once, in order, without empty days", () => {
    const definition = plans.find((item) => item.id === "ot-pentateuch-40")!;
    const books: Book[] = definition.books.map((id) => ({ id, name: id, numberOfChapters: 10 }));
    const schedule = generateSchedule(definition, books);
    expect(schedule).toHaveLength(40);
    expect(schedule.every((day) => day.length > 0)).toBe(true);
    expect(schedule.flat()).toHaveLength(50);
    expect(new Set(schedule.flat()).size).toBe(50);
    expect(schedule.flat()[0]).toBe("GEN.1");
    expect(schedule.flat().at(-1)).toBe("DEU.10");
  });

  it("refuses to create an incomplete schedule", () => {
    expect(() => generateSchedule(plans[0], [])).toThrow("Missing canonical book");
  });
});
