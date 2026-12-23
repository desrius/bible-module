# 05 — Reading-plan seed catalogue

This catalogue is an editorial starter set, not a measured popularity ranking. See `02-research-and-content.md` for sources and caveats.

## Whole Bible

| ID | Name | Duration | Reading style | Notes |
|---|---|---:|---|---|
| whole-canonical-365 | Whole Bible — canonical order | 365 days | Sequential | Default recommendation |
| whole-chronological-365 | Whole Bible — chronological | 365 days | Chronological | Explain approximate chronology |
| whole-mcheyne-365 | M’Cheyne plan | 365 days | Four tracks | NT/Psalms twice, OT once |
| whole-navigators-365 | Navigators Bible Reading Plan | 365 days | Multiple tracks | Balanced daily variety |
| whole-book-at-a-time-365 | Book-at-a-Time | 365 days | Book blocks | Avoid excessive context switching |
| whole-five-day-365 | Five-day Bible plan | 365 days | Weekly cadence | Five reading days plus catch-up |
| whole-180 | Whole Bible in 180 days | 180 days | Sequential/multi-track | High commitment |
| whole-90 | Whole Bible in 90 days | 90 days | Intensive | Clearly label daily load |
| whole-story-365 | One Story / redemptive-historical | 365 days | Thematic | Requires licensed/credited plan schedule if copied |
| whole-horner | Grant Horner-style multi-track | Ongoing | Rotating tracks | Optional advanced plan; high load |

## Old Testament

| ID | Name | Duration | Reading style |
|---|---|---:|---|
| ot-canonical-365 | Old Testament — canonical order | 365 days | Sequential |
| ot-180 | Old Testament in 180 days | 180 days | Sequential |
| ot-365-light | Old Testament in 365 days | 365 days | Lower daily load |
| ot-chronological | Old Testament — chronological | 365 days | Approximate chronology |
| ot-pentateuch-40 | Pentateuch in 40 days | 40 days | Genesis–Deuteronomy |
| ot-history-45 | Historical books in 45 days | 45 days | Joshua–Esther |
| ot-prophets-60 | Prophets in 60 days | 60 days | Major/minor prophets |
| ot-minor-prophets-14 | Minor Prophets in 14 days | 14 days | Hosea–Malachi |
| ot-wisdom-30 | Wisdom literature in 30 days | 30 days | Job, Psalms, Proverbs, Ecclesiastes, Song |
| ot-psalms-proverbs-31 | Psalms & Proverbs in 31 days | 31 days | Selected wisdom readings |

## New Testament

| ID | Name | Duration | Reading style |
|---|---|---:|---|
| nt-canonical-180 | New Testament — canonical order | 180 days | Sequential |
| nt-90 | New Testament in 90 days | 90 days | Sequential |
| nt-60 | New Testament in 60 days | 60 days | Intensive |
| nt-30 | New Testament in 30 days | 30 days | Very intensive |
| nt-5x5x5 | Navigators 5x5x5 | 1 year | Weekdays |
| nt-gospels-acts-30 | Gospels & Acts in 30 days | 30 days | Narrative |
| nt-paul-30 | Paul’s letters in 30 days | 30 days | Epistles |
| nt-general-14 | General Epistles in 14 days | 14 days | Hebrews–Jude |
| nt-24-weeks | New Testament in 24 weeks | 24 weeks | Weekly cadence |
| nt-mcheyne-track | M’Cheyne New Testament track | 1 year | Part of M’Cheyne |

## Schedule generation

Prefer generated schedules:
1. Read canonical book/chapter metadata from the chosen Bible dataset.
2. Calculate chapter or passage units by estimated reading length, not only chapter count.
3. Partition units across the plan duration.
4. Keep passage boundaries intact where possible.
5. Add configurable rest/catch-up days.
6. Store the generated schedule per enrollment so later algorithm changes do not rewrite a user's existing plan.

For chronological and redemptive-historical plans, use a curated, reviewed sequence file. Do not pretend that biblical chronology is exact.
