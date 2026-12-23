# IMANTAS Bible Module

A Bible reading and Scripture memorization module for the IMANTAS ecosystem.

## Implementation status

The application includes a reader, reference and cached-text search, reading plans,
bookmarks and notes, and FSRS-based memorization. Personal features use the central IMANTAS
account and user-scoped D1 data. The interface supports German, English and Lithuanian.
The application is not deployed or ready for a production launch.

The reader offers German, English and Lithuanian interface languages independently of the text
language. The only approved texts are Lutherbibel 1912 (`deu_l12`) and World English Bible
Classic (`eng_web`), both identified in the provider catalog and checked against eBible's
public-domain notices on 2026-12-23. The provider's live catalog must still identify the entry
as public domain; unavailable or changed licensing blocks access. Both provider IDs currently
report 66 canonical books. Lithuanian text remains disabled pending rights and coverage review.
The source version hash is returned by the provider catalog.

### Architecture decision

This folder was documentation-only. Following the existing IMANTAS apps, this is a separate
Vite/React application with a Worker backend, central authentication and shared design tokens.
Public content requests are proxied without user identity; private data is scoped to the
authenticated user. The shared catalogue entry is local only: it needs a shared-package release
and consumer updates before it appears in deployed apps.

The 18 reading plans are generated sequential chapter schedules, not copies of named
publishers' plans. One plan can be active at a time; users can correct completions and browse
missed days. Pausing does not shift the original calendar start date. Memory cards retain their
chosen translation when the reader translation changes. The daily queue prioritizes reviews,
offers up to three new cards per local day and holds new cards when 20 reviews are due; cards
may also be opened manually. The included 80 passage suggestions are editorial references,
not a 500-passage curriculum.

### Offline and privacy

Visited, approved public content is cached. Signed-in users can explicitly opt in to an
unencrypted on-device snapshot containing personal notes and progress, due cards, and selected
chapters. Other people with access to the device can read it. Offline reviews are queued and
synchronized on reconnection; conflicting or failed reviews are retained for export or explicit
discard. Other personal edits require a connection. Cached Bible content is unavailable offline
when its last license-catalog check is more than 24 hours old. Text search covers cached
chapters only, with at most 50 results.

Export and delete controls are in the library. Signing out removes the local snapshot; pending
reviews require confirmation before they are discarded. Provider calls do not include personal
notes or review history.

### Local development

Node.js 22+ and pnpm are required. The shared packages are hosted on GitHub Packages:

```sh
export NODE_AUTH_TOKEN=<github-token-with-read-packages>
pnpm install --frozen-lockfile
cp .dev.vars.example .dev.vars
pnpm exec wrangler d1 migrations apply imantas-bible --local
pnpm test
pnpm build
pnpm exec wrangler dev --local
```

Open the address printed by Wrangler. To rebuild after changing the web UI, run `pnpm build`
again or use `pnpm dev` for a watch build and Worker. The local Worker needs internet access to
the provider and a reachable local authentication service for personal features.

### Before release

An EU-jurisdiction D1 database named `imantas-bible` has been created and bound in
`wrangler.jsonc`; its remote migrations have not been applied. The Worker, custom domain and
other apps have not been deployed. Before release, apply the migrations, deploy and verify the
Worker and domain, release the shared packages, update and redeploy consumers, and complete
the production privacy, rights and accessibility review. Do not advertise the catalogue entry
before the app is reachable. GitHub repository publication is deferred.

## Documents

Prayer is a separate app. The reader's chapter action links to Prayer with a
translation-neutral book/chapter reference; Prayer links back to the reader. These
links require both apps to be deployed at their configured domains.

- `01-product-concept.md` — product scope, user journeys, UX and feature decisions.
- `02-research-and-content.md` — reading-plan shortlist, translation rights research, verse-selection methodology and source register.
- `03-implementation-plan.md` — architecture, data model, API integration, milestones and acceptance criteria.
- `04-memory-system.md` — evidence-informed memorization workflow, card design, review scheduling and metrics.
- `05-reading-plans-seed.md` — initial plan catalogue to implement.
- `06-memory-verses-seed.md` — initial 80-reference high-priority seed set and rules for expanding it to 500.

## Important implementation rules

1. Do not copy copyrighted Bible text into the repository. Store references and fetch text from a source whose license has been checked.
2. Translation availability is not the same as permission to use a translation in a product. Record and display license/attribution metadata.
3. The 500-verse collection is an editorial curriculum, not an objective universal ranking. Public popularity data only covers particular services and user populations.
4. Implement FSRS (or a compatible maintained implementation) for long-term review scheduling; do not invent a home-grown interval formula.
5. Keep user progress independent from Bible provider and translation IDs so the user can change translations without losing progress.

## Recommended MVP

- Bible reader with language/translation selector.
- 3 reading-plan categories and plan enrollment/progress.
- Memorization queue with active recall, cloze mode and typed recall.
- FSRS scheduling, daily review queue and manual reset/suspend.
- Bookmarks and personal notes.
- Offline cache for the user's active reading and due cards.

The initial plan and verse catalogues are deliberately metadata-only. Resolve actual translation IDs against the provider's live catalog during implementation.
