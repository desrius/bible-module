type QueueCard = { suspended: number; due_at: string; state_json: string };
export type RecentReview = { card_id: string; reviewed_at: string; rating: number; previous_reps: number };

export function reviewQueue<T extends QueueCard>(cards: T[], recentReviews: RecentReview[], now: Date, timezone: string) {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" });
  const reviewsToday = recentReviews.filter((review) => date.format(new Date(review.reviewed_at)) === date.format(now));
  const newToday = new Set(reviewsToday.filter((review) => review.previous_reps === 0).map((review) => review.card_id)).size;
  const due = cards.filter((card) => !card.suspended && Date.parse(card.due_at) <= now.getTime());
  const reviewsDue = due.filter((card) => JSON.parse(card.state_json).reps > 0);
  const newDue = due.filter((card) => JSON.parse(card.state_json).reps === 0);
  return {
    cards: [...reviewsDue, ...newDue.slice(0, reviewsDue.length >= 20 ? 0 : Math.max(0, 3 - newToday))],
    reviewsDue: reviewsDue.length,
    reviewedToday: reviewsToday.length
  };
}
