import type { Book } from "./types";

const OT = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL".split(" ");
const NT = "MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" ");

export type Plan = {
  id: string;
  name: string;
  category: "whole" | "ot" | "nt";
  days: number;
  books: string[];
  style: "sequential";
};

function plan(id: string, name: string, category: Plan["category"], days: number, books: string[]): Plan {
  return { id, name, category, days, books, style: "sequential" };
}

export const plans: readonly Plan[] = [
  plan("whole-canonical-365", "Whole Bible — canonical order", "whole", 365, [...OT, ...NT]),
  plan("whole-180", "Whole Bible in 180 days", "whole", 180, [...OT, ...NT]),
  plan("whole-90", "Whole Bible in 90 days", "whole", 90, [...OT, ...NT]),
  plan("ot-canonical-365", "Old Testament — canonical order", "ot", 365, OT),
  plan("ot-180", "Old Testament in 180 days", "ot", 180, OT),
  plan("ot-pentateuch-40", "Pentateuch in 40 days", "ot", 40, OT.slice(0, 5)),
  plan("ot-history-45", "Historical books in 45 days", "ot", 45, OT.slice(5, 17)),
  plan("ot-prophets-60", "Prophets in 60 days", "ot", 60, OT.slice(22)),
  plan("ot-minor-prophets-14", "Minor Prophets in 14 days", "ot", 14, OT.slice(27)),
  plan("ot-wisdom-30", "Wisdom literature in 30 days", "ot", 30, OT.slice(17, 22)),
  plan("nt-canonical-180", "New Testament — canonical order", "nt", 180, NT),
  plan("nt-90", "New Testament in 90 days", "nt", 90, NT),
  plan("nt-60", "New Testament in 60 days", "nt", 60, NT),
  plan("nt-30", "New Testament in 30 days", "nt", 30, NT),
  plan("nt-gospels-acts-30", "Gospels and Acts in 30 days", "nt", 30, NT.slice(0, 5)),
  plan("nt-paul-30", "Paul’s letters in 30 days", "nt", 30, NT.slice(5, 18)),
  plan("nt-general-14", "General Epistles in 14 days", "nt", 14, NT.slice(18, 26)),
  plan("nt-24-weeks", "New Testament in 24 weeks", "nt", 168, NT)
];

export function generateSchedule(plan: Plan, available: readonly Book[]): string[][] {
  const chapters = plan.books.flatMap((id) => {
    const book = available.find((item) => item.id === id);
    if (!book) throw new Error(`Missing canonical book ${id}`);
    return Array.from({ length: book.numberOfChapters }, (_, chapter) => `${id}.${chapter + 1}`);
  });
  if (chapters.length < plan.days) throw new Error("Not enough chapter units for this plan");
  return Array.from({ length: plan.days }, (_, day) =>
    chapters.slice(Math.floor(day * chapters.length / plan.days), Math.floor((day + 1) * chapters.length / plan.days))
  );
}
