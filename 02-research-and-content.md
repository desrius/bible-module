# 02 — Research and content decisions

Research snapshot: 23 December 2026. Re-check provider catalogs and licenses immediately before release; rights and API offerings can change.

## 1. Reading plans: what “top 10” can honestly mean

There is no public, cross-platform, audited global ranking of reading plans. YouVersion publishes periodic “most popular right now” plan lists, but those are time-bound and not divided into OT-only, NT-only and whole-Bible categories. Bible Gateway and other publishers publish plan directories, not comparable usage statistics.

Therefore the lists below are **recommended starter catalogues**, not claimed popularity rankings. Selection criteria: recognizable use, distinct reading approach, practical duration and suitability for an app.

### Whole Bible — recommended 10

| # | Plan | Typical duration | Approach |
|---|---|---:|---|
| 1 | Canonical order / straight through | 1 year | Genesis to Revelation |
| 2 | Chronological Bible | 1 year | Approximate event chronology |
| 3 | M’Cheyne plan | 1 year | Four daily tracks; OT once, NT/Psalms twice |
| 4 | Navigators Bible Reading Plan | 1 year | Multiple tracks: OT, Psalms, Gospels/Acts |
| 5 | Book-at-a-Time | 1 year | Focus on a small number of books at once |
| 6 | Five-day Bible reading plan | 1 year | Five reading days with catch-up/rest days |
| 7 | Whole Bible in 180 days | 180 days | Intensive, high daily load |
| 8 | Whole Bible in 90 days | 90 days | Very intensive |
| 9 | One Story / redemptive-historical plan | 1 year | Canon-wide storyline and thematic connections |
| 10 | Grant Horner-style multi-track system | Ongoing | Multiple rotating book lists; high daily commitment |

### Old Testament — recommended 10

| # | Plan | Typical duration | Approach |
|---|---|---:|---|
| 1 | OT in canonical order | 1 year | Genesis to Malachi |
| 2 | OT in 180 days | 180 days | Faster canonical reading |
| 3 | OT in 365 days | 365 days | Lower daily load |
| 4 | Chronological OT | 1 year | Historical sequence |
| 5 | Pentateuch in 40 days | 40 days | Genesis–Deuteronomy |
| 6 | Historical books in 45 days | 45 days | Joshua through Esther |
| 7 | Prophets in 60 days | 60 days | Major and minor prophets |
| 8 | Minor Prophets in 14 days | 14 days | Twelve minor prophets |
| 9 | Wisdom literature in 30 days | 30 days | Job, Psalms, Proverbs, Ecclesiastes, Song |
| 10 | Psalms and Proverbs in 31 days | 31 days | Selected wisdom-focused daily readings |

### New Testament — recommended 10

| # | Plan | Typical duration | Approach |
|---|---|---:|---|
| 1 | NT in canonical order | 180 days | Matthew to Revelation |
| 2 | NT in 90 days | 90 days | Moderate-fast |
| 3 | NT in 60 days | 60 days | Intensive |
| 4 | NT in 30 days | 30 days | Very intensive |
| 5 | Navigators 5x5x5 | 1 year | Weekday readings, weekends for reflection |
| 6 | Gospels and Acts in 30 days | 30 days | Jesus and the early church |
| 7 | Paul’s letters in 30 days | 30 days | Pauline corpus |
| 8 | General Epistles in 14 days | 14 days | Hebrews, James, Peter, John, Jude |
| 9 | NT in 24 weeks | 24 weeks | Weekly cadence |
| 10 | NT track from M’Cheyne | 1 year | Part of the four-track whole-Bible plan |

**Important:** these are plan templates and descriptions, not permission to copy a publisher's exact daily schedule. Generate schedules algorithmically from canonical book/chapter data where possible. If importing a specific publisher's plan, confirm its license and attribution.

### Sources

- YouVersion, “Top Bible Reading Plans for 2026 (So Far)” — community trends, not category-specific audited ranking: https://blog.youversion.com/2026/07/top-bible-reading-plans-for-2026-in-the-bible-app-so-far/
- Bible Gateway reading plan directory: https://www.biblegateway.com/reading-plans/
- Ligonier plan catalogue (2027 list, useful for established plan types): https://www.ligonier.org/posts/bible-reading-plans
- BibleStudyTogether comparison of plan styles: https://biblestudytogether.com/top-best-bible-reading-plans/
- Bible.software plan catalogue: https://bible.software/plans/

## 2. Bible translations and licensing

### Strong default: Free Use Bible API (AO Lab)

Documentation: https://bible.helloao.org/docs/
Getting started: https://bible.helloao.org/docs/guide/getting-started/
Translation catalog: https://bible.helloao.org/api/available_translations.json
OpenAPI: https://bible.helloao.org/openapi.json

The provider documents:
- 1,500+ translations in 1,100+ languages.
- No API key, account or published rate limit.
- Static JSON endpoints for translation catalog, books and chapters.
- Structured chapter data and simplified verse text.
- Cache/download support; the provider says content may be stored and used commercially subject to each resource's own license.
- More than 120 public-domain translations are described in its current getting-started documentation.

API patterns:
- `GET /api/available_translations.json`
- `GET /api/{translation}/books.json`
- `GET /api/{translation}/{book}/{chapter}.json`
- `GET /api/{translation}/{book}/{chapter}.simple.json`

Use the **simplified** endpoint for plain verse text and the structured endpoint for the full reader with poetry/headings/footnotes. Resolve IDs from the live catalog; never guess translation IDs.

### English

- **World English Bible (WEB):** public domain; modern English, full Bible. Suitable as the default open English translation. eBible states that it may be copied, redistributed, quoted, modified (with a different name if the text is changed), and used commercially. Source: https://ebible.org/bible/details.php?id=eng-web
- **Berean Standard Bible (BSB):** the Free Use Bible API currently describes BSB as public domain. Verify the actual catalog entry and notice at build time: https://bible.helloao.org/api/available_translations.json
- **KJV:** public domain in many jurisdictions, but use a vetted digital text and verify the edition/source. It is older English and should not be the only contemporary option.

Recommendation: ship WEB as the initial English default; optionally add BSB after checking its exact catalog metadata.

### German

- **Lutherbibel 1912:** public domain according to eBible and Digital Bible Society listings. It is an older German text, not equivalent to modern Luther 2017, NGÜ or Schlachter. Sources:
  - https://ebible.org/details.php?all=1&id=deu1912
  - https://bibles.dbs.org/DEUL12/pdf/DEUL12.pdf
- Modern translations such as Luther 2017, Schlachter 2000, Elberfelder, Hoffnung für alle and NGÜ are generally rights-controlled. Do not assume they are free for redistribution just because a website lets users read them.
- Check the live AO Lab catalog for German entries and each entry's exact license flags/notice. If the desired modern translation is not explicitly open for the intended use, contact its rights holder or use a licensed API/provider.

Recommendation: start with Luther 1912 only as a clearly labeled public-domain option. Treat acquisition of a modern German translation as a separate licensing task, not a technical blocker.

### Lithuanian

The situation is more nuanced:
- The Lithuanian Ecumenical Bible (1999; Bible Society of Lithuania) is copyright-protected (© Bible Society of Lithuania, 2012), not public domain. Source: https://arc.dbs.org/data/scripture/LITBSL/
- A public-domain Lithuanian New Testament from 1905 is catalogued by the Digital Bible Society. It is only the New Testament and uses older language. Source: https://arc.dbs.org/data/scripture/LITN05/
- eBible lists **Open Lithuanian Scriptures / Biblica Open Lithuanian Luke–Acts** under CC BY-SA 4.0. It is a portion (Luke–Acts), not the full Bible. Reuse requires attribution and ShareAlike compliance. Source: https://ebible.org/bible/details.php?id=litb
- A public-domain Lithuanian scripture record from 1547 appears in the Digital Bible Society catalog, but it is not a modern complete Bible. Source: https://arc.dbs.org/data/scripture/LITLIT/
- A commercial API lists six contemporary Lithuanian full-Bible translations but identifies them as licensed and paid. Treat its free daily trial as evaluation only, not a production license. Source: https://bibleverse-api.com/translations/language/lithuanian/

Recommendation:
1. Query the AO Lab catalog for `language === "lit"` and inspect each license and canon coverage.
2. If a full modern Lithuanian translation is not explicitly permitted for your product, contact the Bible Society of Lithuania for an app license.
3. For an interim free option, consider the 1905 NT only, clearly labeled as historical/older, and/or the CC BY-SA Luke–Acts portion with exact attribution and ShareAlike compliance.
4. Do not present an incomplete NT/portion as a complete Lithuanian Bible.

### Alternative providers

- **API.Bible:** https://api.bible/ and https://api.bible/bibles. Has open-access and licensed translations. Starter currently documents up to 5,000 calls/month and non-commercial use; commercial use requires Pro and/or publisher-specific licenses. Some translations require unique rights-holder agreements. Do not select it as the default without checking the plan and commercial status. Sources:
  - https://care.api.bible/article/378-comparing-api-bible-plans
  - https://care.api.bible/article/382-which-bible-versions-are-available
  - https://api.bible/faq
- **Digital Bible Library:** https://library.bible/ — discover open and licensed content, with license metadata and an API. Useful for researching Lithuanian options and contacting rights holders.
- **eBible.org:** https://ebible.org/ — useful for public-domain and openly licensed downloadable texts, with per-translation license details.

### Licensing implementation requirements

For every translation, store:
- Provider and provider translation ID.
- Language and localized display name.
- Canon coverage (66-book Protestant, Catholic, partial, etc.).
- Copyright holder, copyright notice and license URL.
- License type (public domain, CC BY, CC BY-SA, custom, unknown).
- Commercial use allowed? Derivatives allowed? Redistribution allowed?
- Required attribution text.
- Date checked and a copy/hash of the license metadata.
- Source text version/hash.

Never infer license from language, API availability, or “free” pricing. Block publishing a translation when its license status is unknown. Show attribution close to the text and in an About/Credits page.

## 3. Top 500 memorization verses: evidence and editorial method

There is no universal “top 500” list. Rankings vary by denomination, language, audience and platform.

Useful public signals:
- BibleMemory.com reports its own most-memorized verses based on activity on its service and publishes a topical collection of 720+ verses. Its current page identifies John 3:16, Galatians 2:20, Romans 3:23, Romans 12:2 and Romans 6:23 among the most memorized. https://biblememory.com/bible-memory-verses-topical
- Its “Top 100” collection currently contains 80 references, and is a useful starter seed, not a global ranking: https://biblememory.com/bible-memory-verses-topical/top-100-verses
- BibleGateway publishes its own most-viewed verse ranking, which measures views rather than memorization: https://www.biblegateway.com/learn/bible-verses/top-verses-2026-year-in-review/
- YouVersion's popular verse page reflects current app trends, not lifetime memorization: https://www.bible.com/popular-bible-verses
- A topical Scripture memory list can help balance themes, but should not be treated as a usage ranking: https://biblicalthinktank.com/wp-content/uploads/2021/06/Memory-verse-list-Full.pdf

### Proposed 500-verse collection composition

Build the 500 as a balanced curriculum, not 500 disconnected slogans:
- 100 core/high-frequency verses: high public memorization signal, central gospel passages, widely taught passages.
- 100 identity, salvation and grace.
- 75 character, holiness, wisdom and obedience.
- 75 prayer, trust, suffering, comfort and hope.
- 75 Jesus, kingdom, discipleship and mission.
- 50 church, relationships, family and service.
- 25 creation, covenant, law, prophets and biblical storyline.

A verse can belong to more than one topic, but should appear only once in the canonical 500. Prefer complete thought units; sometimes a verse range is more faithful to context than an isolated verse. Add a “context note” for commonly decontextualized passages (e.g. Jeremiah 29:11, Philippians 4:13).

### Editorial scoring

Score each candidate 0–5 for:
- Biblical/theological centrality.
- Memorization usefulness (prayer, gospel explanation, encouragement, discipleship).
- Cross-tradition usefulness.
- Public popularity signal.
- Context integrity (higher if it can stand alone without distortion).

Do not allow popularity to outweigh context integrity. Publish the selection rationale and allow users to add any verse outside the curated 500.

## 4. Learning science and algorithm choice

Use **retrieval practice + spaced practice + feedback**:
- Retrieval practice: try to recall before revealing the answer.
- Spacing: schedule reviews with increasing intervals as recall becomes stable.
- Feedback: reveal the correct wording immediately after an attempt.
- Interleaving: mix topics and books rather than drilling only one theme for long periods.
- Elaboration/context: read the paragraph/chapter and understand the meaning before memorizing.
- Multiple retrieval cues: reference, topic, first phrase, cloze and full recall.
- Short sessions: small daily queues are easier to sustain than infrequent marathons.

### Scheduler

Use FSRS (Free Spaced Repetition Scheduler), not a newly invented Leitner-only algorithm. FSRS models memory difficulty/stability/retrievability and is implemented in multiple languages. Official project: https://open-spaced-repetition.github.io/

Anki documentation describes FSRS alongside SM-2 and its learning/relearning steps: https://faqs.ankiweb.net/what-spaced-repetition-algorithm

Use a maintained FSRS implementation compatible with the project's runtime. Persist review events and scheduler state so the algorithm can be upgraded without losing history. Do not claim FSRS is a magic guarantee; it is a scheduling model, and the learner's actual retrieval performance drives it.

### Sources and caveats

- Open Spaced Repetition / FSRS: https://open-spaced-repetition.github.io/
- Anki algorithm and learning steps: https://faqs.ankiweb.net/what-spaced-repetition-algorithm
- Retrieval practice and spaced practice should be core learning mechanics; the app should still encourage reading in context and reflection, not rote recall alone.
