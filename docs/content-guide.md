# PlayBae content guide

Every article targets one primary search intent and is written to be quoted by
both search engines (SEO) and AI answer engines (GEO: ChatGPT, Perplexity,
Gemini, Google AI Overviews). Write original material. Never paraphrase a
competitor's article.

## File and frontmatter

Posts live in `src/content/blog/<slug>.md`. The slug is the URL
(`/blog/<slug>/`), lowercase-kebab-case, and contains the primary keyword.
The schema is enforced in `src/content.config.ts`; the build fails on invalid
frontmatter.

```yaml
---
title: "Would You Rather Questions for Couples: 120 Picks by Mood"   # 10 to 80 chars, keyword first
description: "…"            # 80 to 175 chars, includes the keyword and a concrete promise
pubDate: 2026-12-14
topic: questions             # one of the keys in src/data/topics.ts
tags: ["would you rather", "questions for couples", "date night"]
tldr: "…"                    # 60 to 480 chars; a direct, self contained answer to the title
keyTakeaways:                # 3 to 6 short, factual bullets
  - "…"
faq:                         # 3 to 8 items; real questions people search, 1 to 3 sentence answers
  - question: "…"
    answer: "…"
relatedGames: ["would-you-rather"]   # slugs from src/data/game-slugs.ts, max 4
---
```

Do **not** repeat the title as an H1 in the body, and do not repeat the
`tldr`, key takeaways or FAQ in the body. The layout renders them.

## Structure that ranks and gets cited

1. **Open with the answer.** First paragraph (40 to 70 words) restates the answer
   in plain language. No throat-clearing ("In today's world…").
2. **Question-style H2s** that mirror how people search ("How do you play
   Never Have I Ever as a couple?"). Follow each H2 with a one-sentence direct
   answer, then detail.
3. **At least two Markdown tables**: comparisons, quick-pick matrices
   (time / cost / best for), or rule summaries. Tables need a header row and
   3+ rows.
4. **Numbered listicles** for anything list-shaped, with bold item names
   (`1. **Name**: one line why`). Group long lists under H3 sub themes.
5. **Specifics over adjectives**: times in minutes, costs in ranges, player
   counts, steps. Entities (game names, authors, studies) named explicitly.
6. **Internal links**: 2 to 5 links to games (`/games/<slug>/`) and 1 to 3 to other
   posts (`/blog/<slug>/`), using descriptive anchor text. Only link to slugs
   that exist.
7. **Length**: 1,400 to 2,200 words of body text.

## Accuracy rules

- Never invent statistics, surveys, quotes, testimonials or experts.
- Only reference well-established, verifiable work (e.g. Aron et al., 1997 for
  the 36 Questions; Gary Chapman's *The 5 Love Languages*, 1992; the Gottman
  Institute's research on bids for connection). Describe findings cautiously.
- Relationship advice is general and non-clinical. For abuse, coercion or
  mental-health crises, point readers to professional help.
- Keep content PG 13. "Flirty" means playful, not explicit.

## Voice

Warm, direct, a little playful; second person ("you and your partner").
Short paragraphs (1 to 3 sentences). Inclusive of all couples. Avoid assuming
gender, marriage or living together.
