// Lets the keyboard do what a gamepad's A and B do: Enter with no control focused is the screen's
// own action, and Escape goes back.
import { focusedControl } from './gamepad/focus';

export interface KeyActionsOptions {
	/** The page's window: its keys and its focus. */
	readonly window: Window;
	/** Escape: going back from the screen that shows. */
	readonly onBack?: () => void;
	/** Enter while no control has the focus: the screen's own action. */
	readonly onAction?: () => void;
}

export interface KeyActions {
	/** Stops listening to the keys. */
	dispose(): void;
}

export function createKeyActions({ window, onBack, onAction }: KeyActionsOptions): KeyActions {
	const onKey = (event: KeyboardEvent): void => {
		// Someone else's already, or part of a shortcut or of a word being composed.
		if (event.defaultPrevented || event.isComposing) return;
		if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (event.key === 'Escape') onBack?.();
		// Held down, Enter repeats, and that would sit down and stand up in turn. A focused control
		// takes Enter as a press of its own.
		else if (event.key === 'Enter' && !event.repeat && !focusedControl(window.document))
			onAction?.();
	};
	window.addEventListener('keydown', onKey);
	return {
		dispose() {
			window.removeEventListener('keydown', onKey);
		},
	};
}
