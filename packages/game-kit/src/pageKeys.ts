// A game's own keys on a physical keyboard, as Hidden Word's letters while the word is risked or an
// answer's pick: one listener on the page's document, so that it comes before the app's keys on its
// window, which hands the game only a key that's the game's to take. A combination with Ctrl, Cmd
// or Alt is a shortcut's, a key of a word being composed is the composition's, a field with the
// focus types it, and while a layer covers the game, as a question or the app's menu, it's the
// layer's. It never takes the focus, so that Tab and a gamepad keep their place, and a key the game
// takes does nothing else: neither the page's Enter nor a focused button's press.
import type { Attachment } from 'svelte/attachments';

/** The fields a key types in while one has the focus. */
const FIELDS: readonly string[] = ['INPUT', 'TEXTAREA', 'SELECT'];

/** What's under a layer that covers the game: inert, or hidden by hand where there's no inert. */
const COVERED = '[inert], [aria-hidden="true"]';

/** Whether a key goes into `focused`: a field, or editable text. */
function typesIn(focused: Element | null): boolean {
	if (focused === null) return false;
	return (
		FIELDS.includes(focused.tagName.toUpperCase()) ||
		(focused as Partial<HTMLElement>).isContentEditable === true
	);
}

/**
 * An attachment for an element of the game's screen: while it's attached, each key going down on
 * its page that's the game's goes to `onKey`, with what has the focus, and `onKey` says whether it
 * took it.
 */
export function pageKeys(
	onKey: (event: KeyboardEvent, focused: Element | null) => boolean,
): Attachment<HTMLElement> {
	return (at) => {
		const page = at.ownerDocument;
		const listen = (event: KeyboardEvent): void => {
			if (event.defaultPrevented || event.isComposing) return;
			if (event.ctrlKey || event.metaKey || event.altKey) return;
			if (at.closest(COVERED) !== null) return;
			const focused = page.activeElement;
			if (typesIn(focused)) return;
			if (onKey(event, focused)) event.preventDefault();
		};
		page.addEventListener('keydown', listen);
		return () => page.removeEventListener('keydown', listen);
	};
}
