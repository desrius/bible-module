# 04 — Scripture memorization method

## Goal

Help a learner move from “I recognize this verse” to “I can accurately recall it, with its reference, later and in context.”

The app should combine:
- Meaningful understanding.
- Active retrieval.
- Spaced review.
- Progressive cue removal.
- Feedback and self-assessment.
- Mixed practice across topics.

## Recommended daily workflow

### First 2–4 minutes: learn a new passage

1. Read the verse and surrounding paragraph.
2. Read it aloud once or twice.
3. Identify the main thought in your own words.
4. Divide longer passages into meaningful clauses.
5. Recite each clause, then combine them.
6. Hide the text and attempt a full recall.
7. Reveal and check the wording.
8. Rate honestly.

Keep new cards low: begin with 1–3 new verses per day. Let the due queue determine whether the user should add more.

### Next 3–8 minutes: review due cards

1. Read the prompt.
2. Retrieve the verse before revealing.
3. Reveal the answer.
4. Compare meaning and wording.
5. Rate Again, Hard, Good or Easy.
6. Move to the next card.

Do not show the answer immediately on the front of the card. The retrieval attempt is the point of the exercise.

## Card formats

Use one canonical passage card with optional prompt variants.

| Mode | Front | Back | Purpose |
|---|---|---|---|
| Full recall | Reference or topic | Full text | Main mastery |
| Cloze | Verse with meaningful gaps | Full text | Phrase-level retrieval |
| First-letter | Initial letters of words | Full text | Scaffolded recall |
| Reference → text | Reference | Text | Recall wording |
| Text → reference | Text/topic | Reference | Recall location |
| Typed recall | Reference/topic | Text + comparison | Exact-wording practice |

Do not create a separate FSRS card for every prompt variant by default. Variants should contribute to one passage mastery state unless later evidence suggests separate scheduling is useful.

## Review ratings

- **Again:** could not recall, or recalled only with major help.
- **Hard:** recalled with substantial effort or important omissions.
- **Good:** recalled correctly with normal effort.
- **Easy:** immediate, confident and accurate recall.

For oral recall, the user self-rates. Speech recognition can be an optional later feature; it must not be required for the MVP.

## Spacing

Use FSRS from a maintained implementation. It estimates memory state and schedules the next review based on actual review history and desired retention.

Do not hard-code a fixed “1, 3, 7, 14, 30 days” sequence as the production scheduler. Such a sequence can be used as an onboarding demonstration only. FSRS should own due dates after the learning steps.

Suggested initial settings:
- Desired retention: conservative default around 0.90; expose advanced settings only after the MVP.
- New cards: 1–3/day initially, adjustable.
- Review order: overdue first, then due today, then new cards.
- Daily review cap: configurable; never silently discard overdue cards.
- Learning steps: short same-session retrieval steps, then graduate to FSRS scheduling.
- Relearning: if forgotten, return to a short learning path and let FSRS reschedule.

The precise FSRS package and parameter handling must be chosen after repository/runtime inspection.

## Interleaving and cues

After a learner has a few active verses:
- Mix books and topics in a review session.
- Occasionally ask for the reference after the text.
- Occasionally ask for the text from the reference.
- Use cloze prompts as a scaffold, then remove the scaffold.
- Practice related passages together only occasionally; too much similarity can create interference.

## Context and theological integrity

Before adding a verse:
- Show the paragraph/chapter.
- Offer a one-sentence context note written by an editor or the user.
- Prefer complete thought units over isolated fragments.
- Flag passages commonly quoted without context.
- Let users memorize a longer passage when the surrounding argument is essential.

The app should not claim that memorization equals understanding or spiritual maturity. Encourage reflection and application alongside recall.

## Progress states

- `new` — added but not yet learned.
- `learning` — in initial learning steps.
- `review` — scheduled by FSRS.
- `relearning` — forgotten and being rebuilt.
- `suspended` — excluded from due queue.
- `mastered` — a UI label derived from retention/maturity criteria, not a permanent state.

Avoid an absolute “learned forever” status. Long-term memory requires occasional retrieval.

## Suggested mastery criteria

For UI only, consider a passage “mature” when:
- it has graduated from learning;
- it has several successful reviews;
- its interval exceeds a configurable threshold (e.g. 21 or 30 days);
- recent recall quality is Good/Easy.

A lapse should move it back into review/relearning, not erase the user's achievement history.

## Useful session metrics

- Reviews completed today.
- Due cards remaining.
- Recall success rate over the last 30 days.
- Mature passages.
- Lapses (to help tune difficulty).
- New passages added.
- Average session length.

Avoid public leaderboards, streak pressure and red failure states. A missed day is a scheduling event, not a moral failure.

## Test cases

1. New card starts in learning.
2. Again enters relearning/initial step correctly.
3. Good/Easy graduate as specified by the chosen FSRS implementation.
4. Due date respects user timezone.
5. Late reviews do not create an infinite catch-up burden.
6. Translation switch retains canonical passage identity but warns when wording changes.
7. Deleting a card does not delete the Bible text or the user's unrelated notes.
8. Scheduler upgrade can replay immutable review events or migrate stored state safely.
