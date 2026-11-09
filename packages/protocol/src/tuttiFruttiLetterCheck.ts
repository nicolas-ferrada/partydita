// Tutti Frutti's letter check, as the server's API documents it for clients to mirror while the
// player types: whether an answer starts with the round's letter. The server checks again, and its
// review is what counts.

/** An answer's status: too short to count, right, right only through its article, or wrong. */
export const TUTTI_FRUTTI_LETTER_STATUSES = ['empty', 'ok', 'article', 'wrong_letter'] as const;

export type TuttiFruttiLetterStatus = (typeof TUTTI_FRUTTI_LETTER_STATUSES)[number];

/** The fewest letters and digits an answer takes, once without its article. */
const ANSWER_MIN = 2;

/**
 * A text as the server compares it: lowercase, without accents but with ñ as its own letter, with
 * `- _ / .` as spaces, with nothing but a–z, ñ, 0–9 and single spaces, trimmed. Equal answers are
 * equal here.
 */
export function normalizeTuttiFruttiText(text: string): string {
	return (
		text
			.normalize('NFC')
			.toLowerCase()
			// Taken apart, an ñ is an n and its tilde, and every other accent is a mark of its own.
			.normalize('NFD')
			.replace(/ñ|\p{M}/gu, (mark) => (mark === 'ñ' ? 'ñ' : ''))
			// Any space counts as one: the server checks an answer as it saves it, its spaces collapsed.
			.replace(/[\s_/.-]/g, ' ')
			.replace(/[^a-z0-9ñ ]/g, '')
			.replace(/ +/g, ' ')
			.trim()
	);
}

/**
 * Whether an answer starts with the round's letter, as the server tells it: one leading word from
 * the view's `articles` doesn't count for the letter, and an answer with fewer than 2 letters or
 * digits besides is empty.
 */
export function checkTuttiFruttiLetter(
	answer: string,
	letter: string,
	articles: readonly string[],
): TuttiFruttiLetterStatus {
	const full = normalizeTuttiFruttiText(answer);
	const article = articles.find((word) => full.startsWith(`${word} `));
	const core = article === undefined ? full : full.slice(article.length + 1);
	if (core.replaceAll(' ', '').length < ANSWER_MIN) return 'empty';
	const initial = normalizeTuttiFruttiText(letter);
	if (core.startsWith(initial)) return 'ok';
	if (full.startsWith(initial)) return 'article';
	return 'wrong_letter';
}
