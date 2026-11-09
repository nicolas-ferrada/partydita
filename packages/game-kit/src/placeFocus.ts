// The focus on a control marked by its place, from one round to the next, as a dilemma's halves or
// a hand's actions: each round draws its controls anew, and what comes between, as a reveal, may
// draw none that take the focus, so a focused control goes and the focus falls to the page. The
// game remembers the place of the control that last had it, and the next round's control in that
// place takes it, so that the keyboard and a controller carry on where they were. Once the focus
// moves on to anything else, it's forgotten, and the focus is never taken from what has it.
import type { Attachment } from 'svelte/attachments';

export interface PlaceFocus {
	/** The focus went to `target`, in the game. */
	readonly moved: (target: EventTarget | null) => void;
	/**
	 * An attachment for what draws a round's controls: as they're drawn in it, where a control had
	 * the focus last and nothing has it now, the one in that place takes it.
	 */
	readonly restore: Attachment<HTMLElement>;
}

/** The place `mark` gives `target`, or null for anything it doesn't mark. */
function placeOf(target: EventTarget | null, mark: string): string | null {
	return (target as Partial<Element> | null)?.getAttribute?.(mark) ?? null;
}

/** The focus on the game's controls, each marked by its place in the attribute `mark`. */
export function placeFocus(mark: string): PlaceFocus {
	let held: string | null = null;
	return {
		moved(target) {
			held = placeOf(target, mark);
		},
		restore(within) {
			if (held === null) return;
			const page = within.ownerDocument;
			const active = page.activeElement;
			if (active !== null && active !== page.body) return;
			const controls = [...within.querySelectorAll<HTMLElement>(`[${mark}]`)];
			controls.find((control) => placeOf(control, mark) === held)?.focus({ preventScroll: true });
		},
	};
}
