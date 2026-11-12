// The consent's one line, in the language on screen, cut where its links go, so that the terms of
// use and the privacy notice sit inline, wherever each language puts them.
import { CONSENT_MINIMUM_AGE } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import type { LegalPage } from './legalPages';

/** A piece of the line: its words, or a link to one of the pages. */
export type ConsentPart = { readonly text: string } | { readonly link: LegalPage };

// Each link's place in the line, left as written, then cut there.
const PLACES: Readonly<Record<LegalPage, string>> = { terms: '{terms}', privacy: '{privacy}' };
const PLACE = /\{(terms|privacy)\}/;

/**
 * The line that says what pressing `action`, the label of the button that accepts, confirms: the
 * protocol's age, and both pages, each a link where the language puts it.
 */
export function consentLine(i18n: Pick<I18n, 't'>, action: string): ConsentPart[] {
	const line = i18n.t('consent.line', { action, age: CONSENT_MINIMUM_AGE, ...PLACES });
	// Split with a group, the words and the pages alternate, the words first and last.
	return line
		.split(PLACE)
		.map((piece, i): ConsentPart =>
			i % 2 === 0 ? { text: piece } : { link: piece === 'terms' ? 'terms' : 'privacy' },
		)
		.filter((part) => !('text' in part) || part.text !== '');
}
