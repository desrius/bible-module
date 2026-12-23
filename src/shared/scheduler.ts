import { DefaultScheduler } from "ts-fsrs";
import { z } from "zod";

export const scheduler = DefaultScheduler({ version: "FSRS-7", desiredRetention: 0.9, enableFuzz: false });
const storedStateSchema = z.object({
  stability: z.number(), stabilityFast: z.number(), difficulty: z.number(),
  state: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  scheduleStatus: z.enum(["new", "learning", "review"]),
  dueAt: z.string().datetime(), lastReviewAt: z.string().datetime().nullable(),
  cardId: z.string(), reps: z.number(), lapses: z.number(),
  scheduledDays: z.number(), learningStep: z.number()
});

export function stateFromJson(json: string) {
  const stored = storedStateSchema.parse(JSON.parse(json));
  return { ...stored, dueAt: new Date(stored.dueAt), lastReviewAt: stored.lastReviewAt ? new Date(stored.lastReviewAt) : null };
}
