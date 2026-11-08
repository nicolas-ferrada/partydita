// The languages the server's content comes in: a room's words, questions and categories.

export const CONTENT_LOCALES = ['es', 'en'] as const;

export type ContentLocale = (typeof CONTENT_LOCALES)[number];
