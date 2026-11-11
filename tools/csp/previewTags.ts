// Whether a page carries the tags a shared room's link gets its preview written into, as the API's
// contract asks: each once, `property` first and `content` second, in double quotes, single spaces
// and no other attribute. A tag in any other shape is left as it is, and the link's preview then
// names no room.

/** The properties of the tags a room link's preview is written into. */
const PREVIEW_PROPERTIES = ['og:title', 'og:description'] as const;

const META = /<meta\b[^>]*>/gi;

/** Whether a meta tag, in any shape, is the one for `property`. */
const names = (tag: string, property: string): boolean =>
	new RegExp(
		`\\sproperty\\s*=\\s*(?:"${property}"|'${property}'|${property}(?=[\\s/>]))`,
		'i',
	).test(tag);

/** Whether a meta tag is in the shape a preview is written into. */
const shaped = (tag: string, property: string): boolean =>
	new RegExp(`^<meta property="${property}" content="[^"]*"(?: /)?>$`).test(tag);

/** What's wrong with the page's preview tags, a line each: none when each is there once, shaped. */
export function previewTagProblems(html: string): string[] {
	const tags = html.match(META) ?? [];
	return PREVIEW_PROPERTIES.flatMap((property) => {
		const found = tags.filter((tag) => names(tag, property));
		const [tag] = found;
		if (tag === undefined) return [`The page has no ${property} tag.`];
		if (found.length > 1) {
			return [
				`The page has ${found.length} ${property} tags, and a preview is written into one only.`,
			];
		}
		return shaped(tag, property)
			? []
			: [`The page's ${property} tag isn't in the shape a preview is written into: ${tag}`];
	});
}
