export const TOPICS = {
  games: {
    label: 'Couple Games',
    description: 'Board, card, phone and party games for two: with rules, strategy and the best picks for every mood.',
  },
  questions: {
    label: 'Questions for Couples',
    description: 'Question lists for every stage: deep, funny, flirty and getting to know you prompts to spark real conversation.',
  },
  'long-distance': {
    label: 'Long Distance',
    description: 'Games, rituals and practical advice for couples living apart: across cities, countries and time zones.',
  },
  'date-ideas': {
    label: 'Date Ideas',
    description: 'At home, budget, seasonal and adventurous date ideas, sorted by cost, effort and vibe.',
  },
  communication: {
    label: 'Communication',
    description: 'Exercises, scripts and frameworks that help couples talk, listen and resolve conflict better.',
  },
  'relationship-tips': {
    label: 'Relationship Tips',
    description: 'Small daily habits and evidence informed advice for keeping a relationship close and playful.',
  },
  'healthy-relationships': {
    label: 'Healthy Relationships',
    description: 'Green flags, boundaries and mutual respect: what a healthy partnership looks like in practice.',
  },
  anniversary: {
    label: 'Anniversaries',
    description: 'Anniversary ideas, traditions and gift guides for every milestone and budget.',
  },
  food: {
    label: 'Food & Cooking',
    description: 'Cooking dates, recipe challenges and food centered rituals to share with your partner.',
  },
  movies: {
    label: 'Movies & TV',
    description: 'Movie night formats, watch together ideas and screen time rituals for couples.',
  },
  'coffee-date': {
    label: 'Coffee Dates',
    description: 'Low pressure coffee date ideas, conversation starters and café rituals.',
  },
  outdoors: {
    label: 'Outdoors & Nature',
    description: 'Hiking, picnics, stargazing and outdoor adventures for couples who like fresh air.',
  },
  'health-fitness': {
    label: 'Health & Fitness',
    description: 'Workouts, sports and wellness habits couples can build together.',
  },
  family: {
    label: 'Family & Traditions',
    description: 'Building traditions, blending families and making room for the people you love.',
  },
  pets: {
    label: 'Pets & Animal Lovers',
    description: 'Dates, routines and ideas for couples who share life with animals.',
  },
} as const;

export type TopicSlug = keyof typeof TOPICS;
export const TOPIC_SLUGS = Object.keys(TOPICS) as [TopicSlug, ...TopicSlug[]];
