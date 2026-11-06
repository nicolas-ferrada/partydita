// Which built files a page loads before the app is interactive, read from Vite's build manifest.

/** A chunk of Vite's build manifest, which keys each chunk by its source path. */
export interface ManifestChunk {
	/** The built file, from the build's output folder. */
	readonly file: string;
	readonly isEntry?: boolean;
	/** Chunks loaded along with this one, by their manifest keys. */
	readonly imports?: readonly string[];
	/** Chunks loaded later, through `import()`: never followed into the entry. */
	readonly dynamicImports?: readonly string[];
	/** The stylesheets this chunk brings, as built files. */
	readonly css?: readonly string[];
}

export type Manifest = Readonly<Record<string, ManifestChunk>>;

/**
 * The built files that the page `html` (its manifest key, which is also its path in the output)
 * loads up front: the page, its entry module, that module's static imports, transitively, and
 * their stylesheets. Vite links every one of those stylesheets into the page, so the manifest
 * names all the CSS the page links.
 */
export function entryFiles(manifest: Manifest, html: string): string[] {
	if (!manifest[html]?.isEntry) throw new Error(`${html} is not an entry of the build manifest`);
	const files = new Set([html]);
	const visited = new Set<string>();
	const visit = (key: string): void => {
		if (visited.has(key)) return;
		visited.add(key);
		const chunk = manifest[key];
		if (!chunk) throw new Error(`The build manifest has no chunk ${key}`);
		files.add(chunk.file);
		for (const css of chunk.css ?? []) files.add(css);
		for (const imported of chunk.imports ?? []) visit(imported);
	};
	visit(html);
	return [...files];
}
