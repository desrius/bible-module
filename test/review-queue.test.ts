import { describe, expect, it } from "vitest";
import { reviewQueue } from "../src/shared/review-queue";

const now = new Date("2026-03-29T22:30:00Z");
function card(id: string, reps: number, suspended = 0, due = "2026-03-28T00:00:00Z") {
  return { id, suspended, due_at: due, state_json: JSON.stringify({ reps }) };
}

describe("daily review queue", () => {
  it("prioritizes reviews and caps new cards using the local calendar day", () => {
    const cards = [card("new1", 0), card("review", 1), card("new2", 0), card("new3", 0), card("new4", 0), card("suspended", 2, 1)];
    const history = [
      { card_id: "previous", previous_reps: 0, rating: 3, reviewed_at: "2026-03-29T22:15:00Z" },
      { card_id: "yesterday", previous_reps: 0, rating: 3, reviewed_at: "2026-03-29T21:15:00Z" }
    ];
    const result = reviewQueue(cards, history, now, "Europe/Berlin");
    expect(result.cards.map((item) => item.id)).toEqual(["review", "new1", "new2"]);
    expect(result.reviewedToday).toBe(1);
    expect(result.reviewsDue).toBe(1);
  });

  it("offers only reviews when the backlog reaches the ceiling", () => {
    const cards = [...Array.from({ length: 20 }, (_, i) => card(`review${i}`, 1)), card("new", 0)];
    const result = reviewQueue(cards, [], now, "UTC");
    expect(result.cards).toHaveLength(20);
    expect(result.cards.some((item) => item.id === "new")).toBe(false);
  });
});
