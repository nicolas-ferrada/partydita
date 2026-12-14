// The shape of a locale's texts: English defines the keys, and every locale has exactly those, in
// two parts, those the first screen waits for and those that come after it, as English splits them.
import type { en } from './en';
import type { enLater } from './later/en';

/** The English texts, each typed as its exact string, so a text's parameters can be read off it. */
export type English = typeof en & typeof enLater;

export type MessageKey = keyof English;

/** A locale's texts. A missing or extra key is a type error. */
export type Messages = Readonly<Record<MessageKey, string>>;

/** A locale's texts that the first screen waits for: the keys of English's. */
export type FirstMessages = Readonly<Record<keyof typeof en, string>>;

/** A locale's texts that come after the first screen: the keys of English's. */
export type LaterMessages = Readonly<Record<keyof typeof enLater, string>>;
