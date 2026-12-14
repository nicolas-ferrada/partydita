// The client's build as the checks read it: its page, its plaza, its games, each language's texts
// and the plaza's dressings and piñata, by their keys in Vite's manifest.

/** The client's page: the browser loads it, its entry module and that module's imports up front. */
export const PAGE = 'index.html';

/** The plaza's module, as the manifest keys it: from the client's folder, where Vite's root is. */
export const PLAZA = '../../packages/plaza/src/index.ts';

/** A game's module, as the manifest keys it, by the game's folder in `games/`. */
export const gameModule = (folder: string): string => `../../games/${folder}/src/index.ts`;

/** A language's texts that the first screen waits for, as the manifest keys them, by its locale. */
export const textsModule = (locale: string): string => `../../packages/core/src/i18n/${locale}.ts`;

/** A language's texts that come after the first screen, as the manifest keys them, by its locale. */
export const laterTextsModule = (locale: string): string =>
	`../../packages/core/src/i18n/later/${locale}.ts`;

/** The plaza's dressings' folder, from the repo's root. */
export const DRESSINGS = 'packages/plaza/src/dressings';

/** A dressing's module, as the manifest keys it, by its file in the plaza's dressings. */
export const dressingModule = (file: string): string => `../../${DRESSINGS}/${file}`;

/** The plaza's piñata, as the manifest keys it. */
export const PINATA = '../../packages/plaza/src/pinata/pinata.ts';
