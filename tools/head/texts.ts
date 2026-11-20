// Writes the texts the page names by their keys, from the locale files, as the build makes
// the page. A crawler or a link's preview reads the page before it has a language, so each text
// says the Spanish and then the English, or once where they say it alike, as the app's name.
import { en } from '../../packages/core/src/i18n/en.ts';
import { es } from '../../packages/core/src/i18n/es.ts';

/** A language's texts, by key. */
type Texts = Readonly<Record<string, string>>;

/** The languages each text of the page says, in its order. */
const PAGE_LANGUAGES: readonly Texts[] = [es, en];

const BETWEEN_LANGUAGES = ' · ';

// Where the page names a text: its key, as in %text:page.description%. Vite leaves it be, since
// it isn't an environment variable's name.
const PLACEHOLDER = /%text:([\w.]+)%/g;

/** A text made safe for an HTML attribute in double quotes, or for an element's text. */
const escaped = (text: string): string =>
	text
		.replaceAll('&', '&amp;')
		.replaceAll('"', '&quot;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;');

/** A key's text in a language. Throws when the language lacks it, so a build never ships a key. */
function textOf(texts: Texts, key: string): string {
	const text = Object.hasOwn(texts, key) ? texts[key] : undefined;
	if (text === undefined) throw new Error(`The page names a text a locale file lacks: ${key}`);
	return text;
}

/**
 * The page with each text it names written in, in every one of `languages` in order, once where they
 * say it alike, escaped.
 */
export function writePageTexts(html: string, languages: readonly Texts[] = PAGE_LANGUAGES): string {
	return html.replace(PLACEHOLDER, (_, key: string) =>
		escaped([...new Set(languages.map((texts) => textOf(texts, key)))].join(BETWEEN_LANGUAGES)),
	);
}
