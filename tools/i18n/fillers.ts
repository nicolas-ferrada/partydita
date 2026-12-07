// Which Portuguese texts are still fillers, the English text kept until the interface is translated,
// in each Portuguese locale file and the English and Spanish ones beside it. A text that Spanish says
// as English does, as a name ("Partydita", "Discord") or a number ("{n}"), is the same in every
// language the app carries, and isn't one; nor is a text named as the same as English on purpose.

/** A locale file's one export: its texts by key, or a single text, as a game's name. */
export type LocaleExport = string | Readonly<Record<string, unknown>>;

/** A locale file's texts by key: a single text's key is empty. */
function textsOf(value: LocaleExport): ReadonlyMap<string, unknown> {
	return new Map(typeof value === 'string' ? [['', value]] : Object.entries(value));
}

/**
 * The keys whose Portuguese text is the English one where the Spanish isn't, in English's order,
 * but for those the same as English on purpose.
 */
export function fillers(
	en: LocaleExport,
	es: LocaleExport,
	pt: LocaleExport,
	sameOnPurpose: readonly string[] = [],
): string[] {
	const english = textsOf(en);
	const spanish = textsOf(es);
	const portuguese = textsOf(pt);
	return [...english]
		.filter(([key, text]) => portuguese.get(key) === text && spanish.get(key) !== text)
		.filter(([key]) => !sameOnPurpose.includes(key))
		.map(([key]) => key);
}

/** The keys named as the same as English on purpose whose Portuguese text isn't the English one. */
export function notSame(en: LocaleExport, pt: LocaleExport, sameOnPurpose: readonly string[]) {
	const english = textsOf(en);
	const portuguese = textsOf(pt);
	return sameOnPurpose.filter(
		(key) => !english.has(key) || portuguese.get(key) !== english.get(key),
	);
}

/** How many texts a locale file has: one for a single text. */
export function textCount(value: LocaleExport): number {
	return textsOf(value).size;
}

/** A Portuguese locale file, by its path, with its texts still in English, by key. */
export interface PortugueseFile {
	readonly path: string;
	readonly fillers: readonly string[];
}

/**
 * Why a build can't offer the languages it names: each Portuguese text still in English, as
 * "path key", where it offers Portuguese. None where it doesn't.
 */
export function offerProblems(
	offered: readonly string[],
	files: readonly PortugueseFile[],
): string[] {
	if (!offered.includes('pt')) return [];
	return files.flatMap(({ path, fillers }) => fillers.map((key) => `${path} ${key}`));
}
