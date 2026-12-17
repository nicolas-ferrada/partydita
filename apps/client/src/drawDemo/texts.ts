// The test build's demo of the drawing pad's texts, in each language: they're the test build's alone,
// so they come with the demo's chunk rather than in the app's dictionaries, which the entry carries.
// The pad's and its tools' own texts are game-kit's, in the app's.
import type { Locale } from '@partydita/core';
import { en } from './texts/en';
import { es } from './texts/es';
import { pt } from './texts/pt';

export const DRAW_DEMO_TEXTS: Readonly<Record<Locale, Readonly<Record<keyof typeof en, string>>>> =
	{
		en,
		es,
		pt,
	};
