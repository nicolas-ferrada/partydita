// The languages the server's content comes in: a room's words, questions and categories. Spanish and
// English everywhere; Portuguese (Brazilian) only where the server offers it, which a client knows
// as it builds: where it doesn't, a room asked for in it is Spanish, and `room.set_locale` to it
// answers `bad_locale`.

export const CONTENT_LOCALES = ['es', 'en', 'pt'] as const;

export type ContentLocale = (typeof CONTENT_LOCALES)[number];
