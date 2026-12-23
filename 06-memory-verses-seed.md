# 06 — Memorization verse seed set

## What this list is

This is the **80-reference seed set** currently published in BibleMemory.com's “Top 100 Verses” collection (the collection itself currently contains 80 entries). It is a useful external popularity/selection signal, not a universal or scientifically representative top-100 ranking.

The app's eventual 500-reference collection should be an IMANTAS editorial curriculum: use this seed as the first tranche, then expand with balanced thematic coverage and context review. Do not claim the final 500 are objectively the world's 500 most memorized verses.

Source: https://biblememory.com/bible-memory-verses-topical/top-100-verses

## Seed references

001. 1 Corinthians 6:19
002. 1 Corinthians 10:13
003. 1 John 1:9
004. 1 John 3:16
005. 1 Peter 2:24
006. 1 Peter 3:15-16
007. 1 Peter 5:7
008. 2 Corinthians 5:17
009. 2 Corinthians 5:21
010. 2 Corinthians 12:9
011. 2 Timothy 1:7
012. 2 Timothy 3:16-17
013. Acts 1:8
014. Acts 2:38
015. Acts 4:12
016. Acts 17:11
017. Colossians 3:12
018. Colossians 3:23-24
019. Ephesians 2:8-10
020. Ephesians 3:20-21
021. Galatians 2:20
022. Galatians 5:22-23
023. Genesis 1:1
024. Genesis 1:26
025. Genesis 1:27
026. Hebrews 4:12
027. Hebrews 4:15-16
028. Hebrews 10:24-25
029. Hebrews 11:1
030. Hebrews 11:6
031. Hebrews 12:1-2
032. Hebrews 13:5
033. Isaiah 26:3
034. Isaiah 40:31
035. Isaiah 41:10
036. Isaiah 53:4-5
037. Isaiah 53:6
038. Isaiah 55:8
039. James 1:2-3
040. James 1:12
041. James 5:16
042. Jeremiah 29:11
043. John 1:1
044. John 1:12
045. John 3:16
046. John 3:17
047. John 5:24
048. John 10:10
049. John 11:25
050. John 13:35
051. John 14:6
052. John 14:27
053. John 15:13
054. John 16:33
055. Joshua 1:8
056. Joshua 1:9
057. Matthew 5:16
058. Matthew 11:28-30
059. Matthew 22:37
060. Matthew 28:18
061. Matthew 28:19-20
062. Micah 6:8
063. Philippians 1:6
064. Philippians 4:6-7
065. Philippians 4:8
066. Philippians 4:13
067. Philippians 4:19
068. Proverbs 3:5-6
069. Psalm 37:4
070. Psalm 133:1-2
071. Romans 3:23
072. Romans 5:8
073. Romans 6:23
074. Romans 8:28
075. Romans 8:38-39
076. Romans 10:9-10
077. Romans 10:17
078. Romans 12:1
079. Romans 12:2
080. Romans 15:13

## Additional high-signal references to include in the first expansion review

These appear in BibleMemory.com popularity signals, BibleGateway's most-viewed list, YouVersion trends, or common topical memory collections. They are candidates, not a measured global rank.

- Psalm 23:1-6
- Psalm 91:1-4
- Psalm 119:9-11
- Psalm 121:1-2
- Psalm 139:13-14
- Proverbs 16:3
- Proverbs 16:9
- Isaiah 9:6
- Isaiah 43:1-2
- Jeremiah 31:3
- Matthew 5:3-12
- Matthew 6:9-13
- Matthew 6:25-34
- Matthew 7:7-8
- Matthew 22:37-40
- Mark 10:45
- Luke 9:23
- Luke 19:10
- John 8:31-32
- John 8:58
- John 15:5
- John 17:17
- Acts 20:35
- Romans 1:16-17
- Romans 5:1-2
- Romans 8:1
- Romans 8:31-32
- Romans 12:9-21
- Romans 15:4
- 1 Corinthians 13:4-7
- 1 Corinthians 13:13
- 1 Corinthians 15:3-4
- 1 Corinthians 16:13-14
- 2 Corinthians 4:16-18
- 2 Corinthians 9:7-8
- Galatians 5:16
- Galatians 6:9-10
- Ephesians 4:29-32
- Ephesians 6:10-18
- Philippians 2:5-11
- Philippians 3:13-14
- Colossians 3:1-4
- 1 Thessalonians 5:16-18
- 2 Thessalonians 3:3
- 1 Timothy 4:12
- 2 Timothy 2:15
- Titus 2:11-14
- James 1:5
- James 1:22
- 1 Peter 1:3-5
- 1 Peter 3:18
- 1 John 4:7-10
- 1 John 4:18-19
- 1 John 5:11-13
- Revelation 21:3-4

## Expansion rules to reach 500

Use the composition and editorial scoring in `02-research-and-content.md`. For each additional reference:
1. Resolve the passage in the enabled translations.
2. Read at least the surrounding paragraph and chapter context.
3. Prefer a complete thought unit. If a single verse is misleading alone, select a range.
4. Assign one primary topic and optional secondary topics.
5. Score centrality, memorization usefulness, cross-tradition usefulness, popularity signal and context integrity.
6. Have a human editor review it before publishing.
7. Store only the reference and metadata in this seed file. Fetch the actual Bible wording from the licensed provider at runtime.

## Data shape suggestion

```json
{
  "id": "john-3-16",
  "bookId": "JHN",
  "chapter": 3,
  "startVerse": 16,
  "endVerse": 16,
  "topics": ["salvation", "love", "gospel"],
  "editorialRank": 1,
  "sourceSignals": ["biblememory-top-100"],
  "contextNote": "Read John 3:1-21 to understand the conversation with Nicodemus.",
  "status": "published"
}
```
