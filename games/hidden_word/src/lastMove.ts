// What just happened in the word, in a line, as the production client says it: a letter that's
// there, how many times, or that isn't, a wrong word, or the clock. Each but a letter that's there
// is a mistake, which the line says in white rather than yellow.
import type { HiddenWordLast } from '@partydita/protocol';

/** The line's text, by its key, and its parameters but who moved, and whether it's a mistake. */
export type LastLine =
	| {
			readonly text: 'last.letterOne' | 'last.letterMany' | 'last.letterNone';
			/** Uppercase, as the keys and the board show it. */
			readonly letter: string;
			readonly count: number;
			readonly missed: boolean;
	  }
	| { readonly text: 'last.guess'; readonly word: string; readonly missed: true }
	| { readonly text: 'last.timeout'; readonly missed: true };

/** The line for the last move, or null for a right word, which ends the word and its turns. */
export function lastLineOf(last: HiddenWordLast): LastLine | null {
	switch (last.kind) {
		case 'letter': {
			const letter = last.letter.toUpperCase();
			const count = last.hits;
			if (count === 0) return { text: 'last.letterNone', letter, count, missed: true };
			const text = count === 1 ? 'last.letterOne' : 'last.letterMany';
			return { text, letter, count, missed: false };
		}
		case 'guess':
			return last.right ? null : { text: 'last.guess', word: last.text, missed: true };
		case 'timeout':
			return { text: 'last.timeout', missed: true };
	}
}
