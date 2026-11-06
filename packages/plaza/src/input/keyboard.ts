// The walking keys a player holds on a window: never while they type in a field, and all let go
// whenever the page loses the keyboard, so the avatar never walks on by itself.
import { isWalkingKey, keysDirection } from './keys';
import type { ScreenDirection } from './screen';

export interface Keyboard {
	/** The way the walking keys held now point on screen. */
	direction(): ScreenDirection;
	/** Stops listening, and lets go of every key. */
	dispose(): void;
}

/** What takes typing: a field, a list to pick from, or text the page lets the player edit. */
function takesTyping(target: EventTarget | undefined): boolean {
	if (!target || !('tagName' in target)) return false;
	const element = target as HTMLElement;
	return element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName);
}

/**
 * Follows the walking keys held on `window`. While `walks` says the keys don't walk, as at a table,
 * the keys pressed are left to the page, neither held nor taken.
 */
export function watchKeyboard(window: Window, walks: () => boolean = () => true): Keyboard {
	const { document } = window;
	const held = new Set<string>();
	const letGo = (): void => held.clear();

	const onDown = (event: KeyboardEvent): void => {
		// Released keys go unreported while a Mac's Command key is down.
		if (event.metaKey) letGo();
		if (!isWalkingKey(event.code) || event.defaultPrevented || !walks()) return;
		// A shortcut, as Alt and an arrow going back a page, is the browser's.
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		// The key goes to what has the focus, which may sit in another element's shadow.
		if (takesTyping(event.composedPath()[0])) return;
		// It walks, rather than scroll whatever the page could.
		event.preventDefault();
		held.add(event.code);
	};
	const onUp = (event: KeyboardEvent): void => {
		if (event.key === 'Meta') letGo();
		else held.delete(event.code);
	};
	const onVisibility = (): void => {
		if (document.visibilityState !== 'visible') letGo();
	};

	window.addEventListener('keydown', onDown);
	window.addEventListener('keyup', onUp);
	window.addEventListener('blur', letGo);
	document.addEventListener('visibilitychange', onVisibility);

	return {
		direction: () => keysDirection(held),
		dispose() {
			window.removeEventListener('keydown', onDown);
			window.removeEventListener('keyup', onUp);
			window.removeEventListener('blur', letGo);
			document.removeEventListener('visibilitychange', onVisibility);
			letGo();
		},
	};
}
