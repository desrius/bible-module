# 03 — Implementation plan

## 0. First inspect the existing IMANTAS repository

Before coding, the agent must inspect:
- Current app framework, routing and UI conventions.
- Authentication and user identity model.
- Database and migration strategy.
- Existing app shell/navigation and design tokens.
- Existing deployment, environment variables and CI.
- Existing offline/PWA approach, if any.

Do not introduce a second auth system or a second design system. Integrate as a module in the existing IMANTAS app. If this repository is not yet a web app, propose a small architecture decision record before choosing a stack.

## 1. Recommended architecture

### Bible content adapter

Create a provider-neutral interface:

```ts
interface BibleProvider {
  listTranslations(): Promise<TranslationMetadata[]>;
  listBooks(translationId: string): Promise<BibleBook[]>;
  getChapter(
    translationId: string,
    bookId: string,
    chapter: number
  ): Promise<BibleChapter>;
}
```

Implement `FreeUseBibleApiProvider` first:
- Catalog: `https://bible.helloao.org/api/available_translations.json`
- Books: `/api/{translationId}/books.json`
- Chapter: `/api/{translationId}/{bookId}/{chapter}.json`
- Simplified chapter: `/api/{translationId}/{bookId}/{chapter}.simple.json`

Resolve translation IDs from the live catalog. Filter using explicit license metadata and require manual review when license metadata is missing/ambiguous. Do not make the browser the authority on license eligibility; maintain a reviewed translation allowlist in the backend/config.

### Data flow

- Public Bible text: provider CDN → adapter → cache → reader.
- User-specific progress: authenticated app → application API/server actions → database.
- Reading plan schedules: deterministic plan generator → persisted enrollment schedule.
- Memorization: due-card query → FSRS scheduler → review event + updated card state.
- Offline: cache only permitted translation data and user data according to product policy.

### Storage strategy

The Free Use Bible API documents static JSON resources and allows caching/storing subject to the individual text license. For a small app, use a hybrid:
- Keep translation metadata in the app database.
- Cache chapter JSON at the edge/server or browser cache.
- Optionally mirror approved public-domain translations into managed storage for reliability and offline access.
- Do not bulk mirror copyrighted texts unless the license explicitly permits it.

## 2. Suggested domain model

Names are conceptual; adapt to the existing ORM.

### Content metadata

**BibleTranslation**
- `id`
- `provider`
- `providerTranslationId`
- `languageCode`
- `name`
- `shortName`
- `canon`
- `bookCount`
- `licenseType`
- `licenseUrl`
- `copyrightNotice`
- `commercialUseAllowed`
- `derivativesAllowed`
- `redistributionAllowed`
- `licenseCheckedAt`
- `enabled`

**BibleBook**
- `id` (canonical USFM book ID, e.g. `GEN`, `JHN`)
- `osisId` (optional)
- `order`
- localized names in a separate mapping

**ReadingPlanDefinition**
- `id`, `name`, `category` (`whole`, `ot`, `nt`)
- `description`, `durationDays`, `style`, `sourceUrl`
- `license/credit metadata`
- `scheduleVersion`, `published`

**ReadingPlanDay**
- `planId`, `dayNumber`, `passages[]`, `estimatedMinutes`

**MemoryVerse**
- `id`
- canonical `bookId`, `chapter`, `startVerse`, `endVerse`
- `topics[]`, `editorialRank`, `sourceSignals[]`
- `contextNote`, `difficulty`
- `collectionVersion`, `published`

Do not store verse text in `MemoryVerse`. Fetch text through the selected translation adapter.

### User data

**ReadingPlanEnrollment**
- `id`, `userId`, `planId`
- `startDate`, `status`, `timezone`
- `scheduleSnapshotVersion`
- `currentDay`
- `createdAt`, `pausedAt`, `completedAt`

**ReadingCompletion**
- `id`, `userId`, `enrollmentId`, `dayNumber`
- `passageRef`, `completedAt`, `completionState`
- unique key to prevent duplicate completion rows

**Bookmark**
- `id`, `userId`, canonical passage reference, `createdAt`

**BibleNote**
- `id`, `userId`, canonical passage reference, `body`, timestamps

**MemoryCard**
- `id`, `userId`, canonical passage reference
- `translationId`, `promptMode`, `status`
- FSRS state (difficulty, stability, due date, reps, lapses, learning steps)
- `createdAt`, `suspendedAt`

**MemoryReviewEvent**
- `id`, `cardId`, `userId`
- `reviewedAt`, `rating`, `responseMode`
- `elapsedMs`, `scheduledDays`, `stateBefore`, `stateAfter`
- `schedulerVersion`

Store the review event as immutable history. The current scheduler state can be recalculated from events if required.

## 3. Passage identity and translation changes

Canonical passage key should be independent of translation, e.g.:

`JHN.3.16` or structured `{ bookId: "JHN", chapter: 3, startVerse: 16, endVerse: 16 }`.

If a user changes from German to Lithuanian:
- Keep the same canonical passage.
- Fetch the equivalent text in the new translation if available.
- Warn if the translation has different verse numbering or incomplete canon coverage.
- Keep prior review history, but reset/reconfirm exact-text memorization if wording materially changes.
- Allow a card to retain a chosen memorization translation while the reader uses another translation.

## 4. Reading plan engine

MVP:
- Store plan definitions and schedule rows as versioned data.
- Support one active enrollment.
- Generate start-date-aware day numbers.
- Allow pause/resume and catch-up.
- Missed days remain incomplete; don't auto-complete.
- Allow “continue from today” without forcing the user to mark old days complete.
- Timezone-aware day boundary.

Plan progress should be based on completed passage units, not only calendar date. User can mark one reading complete or partially complete.

## 5. Memorization engine

### Daily queue

Suggested defaults:
- 5 new cards/day maximum, configurable (start at 1–3).
- Due reviews first.
- New cards only if review workload is below a configurable ceiling.
- Do not let users add 20 new cards when they already have a large due queue without warning.
- “Review only” mode should always be available.

### Learning steps

Use short, meaningful phrases:
1. Show verse and context.
2. Read aloud or silently.
3. Hide the final phrase and retrieve.
4. Reveal and check.
5. Hide larger portions.
6. Recite the full verse from reference or topic cue.
7. Rate recall.

This is a guided onboarding flow; subsequent sessions use active recall and FSRS intervals.

### Prompt modes

- `full_recall`
- `cloze`
- `first_letter`
- `reference_to_text`
- `text_to_reference`
- `typed_recall`

A card can have multiple prompt variants, but avoid scheduling all variants as independent cards by default; they should share the same underlying passage mastery state.

### FSRS integration

- Use a maintained FSRS library compatible with the project runtime.
- Keep scheduler version on every review event.
- Ratings map to Again / Hard / Good / Easy.
- “Again” moves card to relearning; do not punish with an arbitrary long interval.
- Support user-configurable desired retention with a conservative default.
- Unit-test due-date calculations and timezone boundaries.
- Provide a migration path when FSRS versions change.

## 6. API and caching

- Add request timeouts and retry with exponential backoff.
- Cache catalog with a short refresh TTL (e.g. 24h); cache immutable chapter content longer where license permits.
- Handle provider 404, missing book, missing chapter, and translation coverage gaps.
- Validate API response schema at the adapter boundary.
- Add a local/dev fixture so the reader and tests do not depend on live provider availability.
- Add attribution rendering per translation.
- Include a provider health check and a graceful “temporarily unavailable” state.

## 7. Search

MVP search:
- Search references and cached text for enabled, licensed translations.
- Search only local content if the user is offline.
- Do not scrape third-party websites for Bible text.
- Add full-text indexing only for translations whose licenses permit indexing/storage.
- Preserve verse boundaries and references in results.

## 8. Security and privacy

- Every user-owned row must be scoped by authenticated user ID.
- Enforce authorization in server-side queries, not only UI.
- Notes and learning events are private by default.
- Do not send notes, personal reading history or review content to third-party AI services.
- Keep Bible text provider calls separate from user identity wherever possible.
- Provide export/delete for user-generated data.

## 9. Milestones

### M0 — Repository discovery and decisions
- Inspect project.
- Document stack, current auth, database, hosting and design system.
- Confirm whether the module is web-only/PWA or also mobile.
- Confirm product use is personal/non-commercial or potentially monetized; this affects translation rights.

**Exit:** short architecture decision record, no code changes yet.

### M1 — Bible reader foundation
- Provider adapter.
- Translation catalog and license allowlist.
- Book/chapter navigation.
- German and English public-domain translations where verified.
- Lithuanian availability/rights investigation.
- Attribution display.
- Chapter cache and loading/error states.

**Exit:** a user can open a chapter in each enabled translation and see its license notice.

### M2 — Reading plans
- Seed plan definitions.
- Plan discovery and detail page.
- Enrollment and generated schedule.
- Today view and completion tracking.
- Pause/resume/catch-up.
- Reading history.

**Exit:** user can enroll, read today's passages and track completion.

### M3 — Memorization MVP
- Seed verse references.
- Add any verse from the reader.
- Learning flow, cloze and full recall.
- FSRS scheduling and due queue.
- Review events and progress dashboard.
- Translation-aware cards.

**Exit:** add a verse, learn it, review it later, and verify that the due date updates correctly.

### M4 — Quality and offline
- Offline cache for selected chapters and due cards.
- Search.
- Accessibility and keyboard support.
- Performance tests.
- Data export and deletion.
- License/attribution audit.

**Exit:** PWA works for cached reading and reviews with network disconnected.

### M5 — Expanded content
- Grow curated memory curriculum to 500.
- Add licensed modern German and Lithuanian versions if approved.
- Add audio and optional speech-assisted recall.
- Add multiple active reading plans if user demand justifies it.

## 10. Acceptance criteria

### Bible
- Translation catalog is sourced dynamically but enabled translations are rights-reviewed.
- User can switch language and translation.
- Book/chapter/verse references are stable.
- Attribution is visible and accurate.
- No unsupported text is displayed as a complete translation.

### Plans
- Whole Bible, OT and NT categories exist.
- Each plan has a duration, style and preview.
- Enrollment is timezone-aware.
- Completion can be corrected.
- Missed days do not cause loss of progress.

### Memorization
- New card can be created from any reader passage.
- Due cards are scheduled by FSRS.
- User can rate recall and optionally type the answer.
- Reviews are stored as immutable events.
- Translation changes do not silently invalidate learned wording.
- User can suspend, delete, reset or export cards.

### Quality
- No user can read another user's notes/review history.
- API outage does not destroy progress.
- Offline state is explicit.
- All external text has verified license metadata.

## 11. Agent execution instructions

Work in small, reviewable increments. Before implementation:
1. Inspect the repository and report the existing stack.
2. Identify existing reusable components and auth/data conventions.
3. Propose the smallest integration plan.
4. Confirm translation license status from primary sources.
5. Implement M1 before attempting plans or memorization.

Do not:
- replace the project's framework without approval;
- add a new authentication provider if one already exists;
- copy full copyrighted translations into source control;
- invent translation IDs;
- claim the 500 verses are objectively “the top 500”;
- implement a custom spaced-repetition algorithm when a maintained FSRS library is available.
