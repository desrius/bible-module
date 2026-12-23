# 01 — Product concept

## Product vision

Build a calm, personal Bible companion inside IMANTAS. It should make two habits easy to sustain:

- Read Scripture consistently, at a pace that fits real life.
- Internalize Scripture through deliberate recall and spaced review, not merely rereading.

The Bible reader is the foundation. Reading plans provide structure; memorization turns selected passages into a long-term personal practice.

## Product principles

1. **Scripture first:** minimal UI, no gamification that trivializes the text, no ads or engagement tricks.
2. **Consistency over streak pressure:** missed days are recoverable; never shame the user or silently mark missed readings complete.
3. **Translation-neutral progress:** a user's reading and memorization state belongs to a canonical passage reference, not a particular translation.
4. **Context matters:** always provide a way to open the surrounding chapter. Avoid presenting a verse fragment as if it were the whole thought.
5. **Recall before recognition:** memorization sessions should ask the user to retrieve the verse before revealing it.
6. **Private by default:** notes, bookmarks, learning history and reading history are personal unless sharing is explicitly added later.
7. **Rights-aware content:** each translation is an independently licensed content source. Never assume that “free to read” means “free to redistribute in an app.”

## Main navigation

- **Today** — today's reading, due memory cards, continue reading, short progress summary.
- **Bible** — book/chapter reader, translation selector, search, bookmarks and notes.
- **Plans** — discover plans, compare duration/pace, enroll, pause, switch or archive.
- **Memorize** — due queue, new cards, all cards, collections, progress and settings.
- **Library** — saved passages, notes, highlights and custom collections.

Keep the first release focused. A social feed, public profiles, group competitions, AI-generated devotional commentary and church administration are explicitly out of scope.

## Key user journeys

### A. Start a reading plan

1. Open Plans.
2. Filter by Whole Bible, Old Testament or New Testament.
3. See estimated daily time, duration, reading style and catch-up policy.
4. Preview a week before enrolling.
5. Choose start date, days of week and daily target.
6. Today displays the assigned passages.
7. User marks a passage complete only after reading it; progress can be corrected later.

### B. Read a passage

1. Open a plan item or navigate to a book/chapter.
2. Render headings, poetry, paragraph boundaries and footnotes when provided by the translation.
3. Switch translation without losing scroll position.
4. Select a verse to bookmark, add a note, or add it to memorization.
5. Offer “read context” and “compare translation” actions.
6. Cache the current and next planned readings for offline access.

### C. Learn a verse

1. Choose a suggested verse, a topical collection or any verse from the reader.
2. Select the preferred memorization language/translation.
3. Read the verse in context; optionally listen to it.
4. Add it to the learning queue.
5. The app guides the learner through short learning steps.
6. Later reviews begin with a prompt, not the answer.
7. The learner rates recall honestly; FSRS schedules the next review.
8. The learner can see New, Learning, Review, Mature and Relearning states.

### D. Practice a due card

1. Show reference and a prompt (e.g. first phrase, topic, or “recite this passage”).
2. User recalls aloud or silently before revealing.
3. Reveal the verse and compare against the chosen translation.
4. Rate Again / Hard / Good / Easy.
5. Optionally type the verse for stricter practice.
6. Show a short explanation of what is being practiced, not a score-heavy game.

## Reading-plan discovery UX

Each plan card should display:

- Name and category.
- Duration (or “ongoing”).
- Approximate daily reading volume/time, clearly labeled as an estimate.
- Style: canonical order, chronological, multi-track, book-at-a-time, topical.
- Difficulty/commitment indicator based on reading load, not theological value.
- Whether it has rest/catch-up days.
- Source/credit if adapted from an external plan.
- A 7-day preview.

Allow multiple active plans eventually, but MVP should default to one active plan to keep Today useful.

## Memorization UX

### Card face

Front:
- Reference (or topic prompt, configurable).
- Prompt type: full recall, first-letter cue, cloze deletion, or continuation.
- Optional audio play button, but audio must not autoplay.

Back:
- Verse text in the selected translation.
- Reference and surrounding-context link.
- Optional personal reflection note.
- Attribution/copyright notice when required.

### Learning modes

- **Read and understand:** show the passage and context before memorization.
- **Phrase building:** reveal the verse in short meaningful clauses; learner repeats each clause, then combines them.
- **Cloze:** hide selected meaningful words/phrases.
- **First-letter cue:** show the first letter of each word as a scaffold.
- **Typed recall:** type the passage, with punctuation-insensitive comparison and a configurable strictness level.
- **Oral recall:** learner self-rates after reciting; future speech recognition may be optional, not a dependency.
- **Reference recall:** practice both the verse and its address (book/chapter/verse).

Avoid making exact punctuation a prerequisite for success. Translation wording matters, but minor punctuation/capitalization differences should not be treated as failed recall.

## Progress and motivation

Show useful measures:
- Due today / completed today.
- New verses learned this month.
- Mature verses retained.
- Review accuracy trend.
- Reading-plan completion and days read.
- A “neglected cards” view for passages repeatedly forgotten.

Do not optimize for streaks. If a streak is shown, make it secondary and allow grace days.

## Accessibility and localization

- UI language: German, Lithuanian and English from the start.
- Bible text language is independent from UI language.
- Support screen readers, keyboard navigation, large text, high contrast and reduced motion.
- Use locale-aware book names and verse-reference formatting.
- Keep canonical book IDs stable (USFM book identifiers) and map localized names separately.

## Non-goals for MVP

- Public verse leaderboards.
- Social feed or public notes.
- AI-written interpretations presented as authoritative.
- User-generated Bible translations.
- Automatic doctrinal scoring.
- Audio recording storage.
- Complex church/group plan administration.

## Success criteria

- A new user can enroll in a plan in under one minute.
- A user can start a review session in one tap from Today.
- Every displayed translation has verified usage rights and correct attribution.
- Changing translation does not reset progress.
- A review session can be completed in 3–10 minutes.
- Offline mode can show cached readings and due cards.
