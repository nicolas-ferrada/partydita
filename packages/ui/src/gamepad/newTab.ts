// A gamepad's A on a link that opens a new tab. A browser opens one only on the player's own
// press, and not every browser takes a gamepad's for one: Chromium and Firefox do as they read the
// pressed button, while Safari doesn't.

/** Whether a click on `control` opens its link in a new tab. */
export function opensTab(control: HTMLElement): control is HTMLAnchorElement {
	return (
		control.localName === 'a' &&
		control.hasAttribute('href') &&
		control.getAttribute('target')?.toLowerCase() === '_blank'
	);
}

/**
 * Whether the browser counts the press now as the player's own, which a new tab needs. One that
 * can't say, as Safari before 16.4, is taken as one that doesn't count it: Safari counts no
 * gamepad's press.
 */
export function mayOpenTab(window: Window): boolean {
	const { navigator } = window;
	return 'userActivation' in navigator && navigator.userActivation.isActive;
}

/**
 * Clicks `link`, as A presses any control, and where no handler of the link's own takes the click,
 * as one that opens it through the platform, keeps the browser from the tab it would refuse, and
 * hands the link's address to `onBlocked` instead.
 */
export function pressBlockedLink(
	window: Window,
	link: HTMLAnchorElement,
	onBlocked: (address: string) => void,
): void {
	// On the window, so that it comes after every handler of the page's, delegated ones included.
	const take = (event: Event): void => {
		if (event.target !== link || event.defaultPrevented) return;
		event.preventDefault();
		onBlocked(link.href);
	};
	window.addEventListener('click', take);
	try {
		link.click();
	} finally {
		window.removeEventListener('click', take);
	}
}
