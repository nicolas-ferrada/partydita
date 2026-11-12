// Marks the page's root while the keyboard is the input in use, as the gamepad's navigation marks it
// for a gamepad: from a key that drives the page, until a pointer goes down. What shows a key's hint,
// as Play's Enter on a computer, shows under it. Components' styles name it as html[data-keys].
const KEYS_MARK = 'data-keys';

// Held alone, they drive nothing: a shortcut's start, or a switch to another window.
const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'OS', 'CapsLock']);

/** Marks the root of `window`'s page as its keys and pointers say, until the function it returns. */
export function markKeyboard(window: Window): () => void {
	const root = window.document.documentElement;
	const onKey = (event: KeyboardEvent): void => {
		// A shortcut of the browser's or the system's isn't the player driving the page.
		if (MODIFIERS.has(event.key) || event.ctrlKey || event.metaKey || event.altKey) return;
		root.setAttribute(KEYS_MARK, '');
	};
	const unmark = (): void => root.removeAttribute(KEYS_MARK);
	window.addEventListener('keydown', onKey, true);
	window.addEventListener('pointerdown', unmark, true);
	return () => {
		window.removeEventListener('keydown', onKey, true);
		window.removeEventListener('pointerdown', unmark, true);
		unmark();
	};
}
