// The sheet's fields as the screen reads them while the player writes: each answer's mark, from the
// letter check the API documents for clients to mirror (`checkTuttiFruttiLetter`) and from what
// the server didn't let through, how many count toward STOP!, what its button says, and the field Enter goes to. The server checks again, and its
// review is what counts.
import { checkTuttiFruttiLetter, type TuttiFruttiBastaMode } from '@partydita/protocol';

/** What an answer's field shows of it. */
export interface AnswerMark {
	/** It counts toward STOP!: it starts with the letter, or only its article does. */
	readonly filled: boolean;
	/**
	 * What the line under the field says in place of the category's hint: that the word isn't allowed,
	 * that it doesn't start with the letter, or that only its article does, so it goes to a vote. Null
	 * for the hint.
	 */
	readonly says: 'blocked' | 'wrong' | 'article' | null;
}

/** An answer as the server compares it: its spaces collapsed and trimmed. */
const cleaned = (answer: string): string => answer.replace(/\s+/g, ' ').trim();

/**
 * The mark of `answer` in a round of `letter`, whose leading `articles` don't count. `blocked` is
 * the text the server last refused there: the field says so until the player changes it.
 */
export function markOf(
	answer: string,
	letter: string,
	articles: readonly string[],
	blocked?: string,
): AnswerMark {
	if (blocked !== undefined && cleaned(answer) === cleaned(blocked)) {
		return { filled: false, says: 'blocked' };
	}
	const status = checkTuttiFruttiLetter(answer, letter, articles);
	return {
		filled: status === 'ok' || status === 'article',
		says: status === 'wrong_letter' ? 'wrong' : status === 'article' ? 'article' : null,
	};
}

/** How many of the sheet's fields count toward STOP!, from their `marks`. */
export function filledOf(marks: readonly AnswerMark[]): number {
	return marks.filter(({ filled }) => filled).length;
}

/**
 * What STOP!'s button says: that nobody may call it in this game, that it may be called, or how
 * many categories are left to fill before it may.
 */
export type BastaSay =
	| { readonly kind: 'off' }
	| { readonly kind: 'ready' }
	| { readonly kind: 'left'; readonly count: number };

/**
 * STOP!'s button with `filled` of `total` categories filled, as the game's `mode` lets it be called:
 * with every one filled, or every one but one.
 */
export function bastaOf(mode: TuttiFruttiBastaMode, filled: number, total: number): BastaSay {
	if (mode === 'off') return { kind: 'off' };
	const need = mode === 'all_but_one' ? total - 1 : total;
	return filled >= need ? { kind: 'ready' } : { kind: 'left', count: need - filled };
}

/**
 * Where Enter in the field `from` goes, among the fields `ids` in their order: the next one that
 * holds nothing, going round past the last, `from` itself last; or null once every one holds
 * something.
 */
export function nextEmpty(
	ids: readonly string[],
	texts: Readonly<Record<string, string>>,
	from: string,
): string | null {
	const at = ids.indexOf(from);
	for (let step = 1; step <= ids.length; step += 1) {
		const id = ids[(at + step) % ids.length];
		if (id !== undefined && (texts[id] ?? '').trim() === '') return id;
	}
	return null;
}
