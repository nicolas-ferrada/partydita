// Which built files a page loads before the app is interactive, with the fonts its first screen
// draws in, and which a lazy chunk loads after it, read from Vite's build manifest; and whether the
// chunks that are to load on their own do.

/** A chunk of Vite's build manifest, which keys each chunk by its source path. */
export interface ManifestChunk {
	/** The built file, from the build's output folder. */
	readonly file: string;
	readonly isEntry?: boolean;
	/** Loaded through `import()`, as a chunk of its own. */
	readonly isDynamicEntry?: boolean;
	/** Chunks loaded along with this one, by their manifest keys. */
	readonly imports?: readonly string[];
	/** Chunks loaded later, through `import()`: never followed into the entry. */
	readonly dynamicImports?: readonly string[];
	/** The stylesheets this chunk brings, as built files. */
	readonly css?: readonly string[];
	/** The other files this chunk's code refers to, such as images, as built files. */
	readonly assets?: readonly string[];
}

export type Manifest = Readonly<Record<string, ManifestChunk>>;

interface Reached {
	/** The chunks' files and their stylesheets. */
	readonly files: string[];
	readonly assets: string[];
}

/** What loading the chunk `key` brings: it and its static imports, transitively. */
function reach(manifest: Manifest, key: string): Reached {
	const files = new Set<string>();
	const assets = new Set<string>();
	const visited = new Set<string>();
	const visit = (current: string): void => {
		if (visited.has(current)) return;
		visited.add(current);
		const chunk = manifest[current];
		if (!chunk) throw new Error(`The build manifest has no chunk ${current}`);
		files.add(chunk.file);
		for (const css of chunk.css ?? []) files.add(css);
		for (const asset of chunk.assets ?? []) assets.add(asset);
		for (const imported of chunk.imports ?? []) visit(imported);
	};
	visit(key);
	return { files: [...files], assets: [...assets] };
}

/**
 * The built files that the page `html` (its manifest key, which is also its path in the output)
 * loads up front: the page, its entry module, that module's static imports, transitively, and
 * their stylesheets, with the files their code and stylesheets refer to, as the fonts its first
 * screen draws its text in. Vite links every one of those stylesheets into the page, so the
 * manifest names all the CSS the page links.
 */
export function entryFiles(manifest: Manifest, html: string): string[] {
	if (!manifest[html]?.isEntry) throw new Error(`${html} is not an entry of the build manifest`);
	const { files, assets } = reach(manifest, html);
	return [...new Set([html, ...files, ...assets])];
}

/**
 * The built files that importing the lazy chunk `key` adds to those `loaded` already: its code,
 * its static imports, transitively, their stylesheets, and the assets their code refers to.
 */
export function lazyFiles(manifest: Manifest, key: string, loaded: readonly string[]): string[] {
	if (!manifest[key]?.isDynamicEntry) {
		throw new Error(`${key} is not a lazy chunk of the build manifest`);
	}
	const { files, assets } = reach(manifest, key);
	const skipped = new Set(loaded);
	return [...files, ...assets].filter((file) => !skipped.has(file));
}

/**
 * What's wrong with where the games load, a line each: each game's module, by its manifest key, is
 * to be a lazy chunk of its own that the page `html` doesn't load up front. A game imported with
 * the entry's code would have no chunk of its own, and one never imported has none either.
 */
export function gamesInEntry(manifest: Manifest, html: string, games: readonly string[]): string[] {
	const entry = new Set(entryFiles(manifest, html));
	return games.flatMap((key) => {
		const chunk = manifest[key];
		if (!chunk?.isDynamicEntry) {
			return [
				`${key} isn't a chunk of its own: load it with a deferred import(), as the registry does`,
			];
		}
		return entry.has(chunk.file) ? [`${key} loads with the entry`] : [];
	});
}

/**
 * What's wrong with where the plaza's later pieces load, a line each: each one's module, by its
 * manifest key, as a dressing of the table or the piñata, is to be a lazy chunk of its own that
 * neither the page `html` nor the plaza's chunk `plaza` loads, so that none weighs on the plaza
 * until it's asked for: a dressing as a game is picked, the piñata as a room has one.
 */
export function piecesInPlaza(
	manifest: Manifest,
	html: string,
	plaza: string,
	pieces: readonly string[],
): string[] {
	const entry = entryFiles(manifest, html);
	const loaded = new Set([...entry, ...lazyFiles(manifest, plaza, entry)]);
	return pieces.flatMap((key) => {
		const chunk = manifest[key];
		if (!chunk?.isDynamicEntry) {
			return [`${key} isn't a chunk of its own: load it with import()`];
		}
		return loaded.has(chunk.file) ? [`${key} loads with the plaza`] : [];
	});
}

/**
 * What's wrong with where the languages' texts load, a line each: each language's, by its manifest
 * key, is to be a lazy chunk of its own that the page `html` doesn't load up front, so that a page
 * carries the texts of the language it shows and not the others'.
 */
export function textsInEntry(manifest: Manifest, html: string, texts: readonly string[]): string[] {
	const entry = new Set(entryFiles(manifest, html));
	return texts.flatMap((key) => {
		const chunk = manifest[key];
		if (!chunk?.isDynamicEntry) {
			return [
				`${key} isn't a chunk of its own: load a language's texts with import(), one at a time`,
			];
		}
		return entry.has(chunk.file) ? [`${key} loads with the entry`] : [];
	});
}

/** The heaviest of several sets of files, by the sum of `size` over each one's files. */
export function heaviest(
	sets: readonly (readonly string[])[],
	size: (path: string) => number,
): readonly string[] {
	const weigh = (set: readonly string[]): number => set.reduce((sum, path) => sum + size(path), 0);
	return sets.reduce<readonly string[]>((most, set) => (weigh(set) > weigh(most) ? set : most), []);
}
