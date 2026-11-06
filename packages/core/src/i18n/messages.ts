// The shape of a locale's texts: English defines the keys, and every locale has exactly those.
import type { en } from './en';

/** The English texts, each typed as its exact string, so a text's parameters can be read off it. */
export type English = typeof en;

export type MessageKey = keyof English;

/** A locale's texts. A missing or extra key is a type error. */
export type Messages = Readonly<Record<MessageKey, string>>;
