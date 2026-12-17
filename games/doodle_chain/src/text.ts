// A phrase or a description as the contract takes it: its words with single spaces, without control
// characters, from 3 to 60 characters, with a letter. The server checks the rest, as a link or a
// blocked word; this only keeps "Listo" from sending what it would refuse for its length alone.
import { DOODLE_TEXT } from '@partydita/protocol';

// Control characters, which the server takes out before it counts.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/g;

/** `text` as the server counts it: no control characters, single spaces, nothing around it. */
export function cleanText(text: string): string {
	return text.replace(CONTROL, '').replace(/\s+/g, ' ').trim();
}

/** Whether `text`, cleaned, may be delivered: long enough, not too long, and with a letter. */
export function textReady(text: string): boolean {
	const clean = cleanText(text);
	const length = [...clean].length;
	return length >= DOODLE_TEXT.min && length <= DOODLE_TEXT.max && /\p{L}/u.test(clean);
}

/** A text's words, as the contract's `link` counts them: split on single spaces. */
export function wordsOf(text: string): string[] {
	return text.split(' ');
}
