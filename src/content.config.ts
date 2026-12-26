import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { TOPIC_SLUGS } from './data/topics';
import { GAME_SLUGS } from './data/game-slugs';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(10).max(80),
    description: z.string().min(80).max(175),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    topic: z.enum(TOPIC_SLUGS),
    tags: z.array(z.string()).min(1).max(10),
    /** Answer-first summary shown above the article and used for AI/GEO extraction. */
    tldr: z.string().min(60).max(480),
    keyTakeaways: z.array(z.string()).min(3).max(6),
    faq: z
      .array(z.object({ question: z.string(), answer: z.string() }))
      .min(3)
      .max(8),
    relatedGames: z.array(z.enum(GAME_SLUGS)).max(4).default([]),
    author: z.string().default('PlayBae Editorial'),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };
