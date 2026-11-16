// The splash's hand-over to the first screen: it fades out under the plaza or the entry as they come
// over it, its stylesheet's fade (`.going`), and once faded it's gone, so that nothing of it moves on
// behind the page; it shows again at once, as while the 3D plaza loads once it's turned back on.
import type { Timers } from '@partydita/core';

/** What it changes of the splash's element. */
export interface SplashElement {
	hidden: HTMLElement['hidden'];
	readonly classList: Pick<DOMTokenList, 'add' | 'remove'>;
}

// The class its stylesheet fades it out by.
const GOING = 'going';

/** Shows the splash, or has it go, `fade` milliseconds long. */
export function splashShow(
	splash: SplashElement,
	timers: Timers,
	fade: number,
): (shown: boolean) => void {
	let going: number | undefined;
	return (shown) => {
		if (going !== undefined) timers.clearTimeout(going);
		going = undefined;
		if (shown) {
			splash.classList.remove(GOING);
			splash.hidden = false;
			return;
		}
		if (splash.hidden) return;
		splash.classList.add(GOING);
		going = timers.setTimeout(() => {
			going = undefined;
			splash.hidden = true;
			splash.classList.remove(GOING);
		}, fade);
	};
}
