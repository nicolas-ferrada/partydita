// The test build's demo of an action game's texts, in each language: they're the test build's alone,
// so they come with the demo's chunk rather than in the app's dictionaries, which the entry carries.
import type { Locale } from '@partydita/core';
import { en } from './texts/en';
import { es } from './texts/es';
import { pt } from './texts/pt';

export const DEMO_TEXTS: Readonly<Record<Locale, Readonly<Record<keyof typeof en, string>>>> = {
	en,
	es,
	pt,
};
