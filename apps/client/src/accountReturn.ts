// Where the page goes on to the account screen: a sign-in that started there came back, or the page
// was opened with it, as the site's page on deleting an account links it. The screen opens once the
// sign-in is over and the player is in, once: at once with a session, or once one comes. Until then
// the way waits, and the entry says where it goes. Why the sign-in failed shows there once:
// closing the screen clears it.
import type { Session } from '@partydita/core';
import type { Menu } from './menu';
import type { WebSignIn } from './webSignIn';

/** Whether the page still waits to open the account screen for the player, as a store. */
export interface AccountWay {
	/** A store's subscribe: calls `run` with whether it waits, now and whenever it changes. */
	subscribe(run: (waits: boolean) => void): () => void;
	readonly waits: boolean;
}

export interface AccountWayOptions {
	/** The sign-in that came back, once its start has read where it said to go on to. */
	readonly webSignIn: Pick<WebSignIn, 'subscribe' | 'state' | 'destination' | 'dismiss'>;
	readonly session: Pick<Session, 'subscribe' | 'state'>;
	/** Whether the account screen is open. */
	readonly account: Pick<Menu, 'subscribe' | 'setOpen'>;
	/**
	 * The start's renewal of a session saved on the device, which says whether the server still
	 * takes it: the way waits for it, so that a session it no longer takes never opens the screen
	 * and spends the way, and the entry it ends on still says where it goes. Left out, the session
	 * is taken as it is.
	 */
	readonly checked?: Promise<unknown>;
}

/**
 * Opens the account screen where the page goes on to it, once the sign-in that came back is over,
 * picked up, failed or answered on "Before you play", and the player is in, however they got in.
 * Once at most: from then on, the way no longer waits. Whenever the screen closes, why the
 * sign-in failed is dismissed, so that it doesn't show when it opens again.
 */
export function wayToAccount({
	webSignIn,
	session,
	account,
	checked,
}: AccountWayOptions): AccountWay {
	let waits = webSignIn.destination.open === 'account';
	const runs = new Set<(waits: boolean) => void>();
	const way: AccountWay = {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: boolean): void => run(value);
			runs.add(entry);
			entry(waits);
			return () => {
				runs.delete(entry);
			};
		},
		get waits() {
			return waits;
		},
	};
	if (!waits) return way;

	let sessionChecked = checked === undefined;
	const open = (): void => {
		const back = webSignIn.state.kind;
		if (!waits || !sessionChecked || back === 'signingIn' || back === 'terms') return;
		if (session.state === null) return;
		waits = false;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(waits);
		account.setOpen(true);
	};
	webSignIn.subscribe(open);
	session.subscribe(open);
	const settled = (): void => {
		sessionChecked = true;
		open();
	};
	void checked?.then(settled, settled);

	let shown = false;
	account.subscribe((now) => {
		if (shown && !now) webSignIn.dismiss();
		shown = now;
	});
	return way;
}
