// Where a sign-in started from the account screen brings the page back, the screen opens again once
// the sign-in is over, for a player who's in: to show the account as it is now, or why the sign-in
// failed, once: closing the screen clears it.
import type { Session } from '@partydita/core';
import type { Menu } from './menu';
import type { WebSignIn } from './webSignIn';

export interface AccountReturnOptions {
	/** The sign-in that came back, once its start has read where it said to go on to. */
	readonly webSignIn: Pick<WebSignIn, 'subscribe' | 'destination' | 'dismiss'>;
	readonly session: Pick<Session, 'state'>;
	/** Whether the account screen is open. */
	readonly account: Pick<Menu, 'subscribe' | 'setOpen'>;
}

/**
 * Opens the account screen once the sign-in that came back to it is over: picked up, failed, or
 * answered on "Before you play", but only for a player who's in then. Once at most. Whenever the
 * screen closes, why the sign-in failed is dismissed, so that it doesn't show when it opens again.
 */
export function reopenAccount({ webSignIn, session, account }: AccountReturnOptions): void {
	if (webSignIn.destination.open !== 'account') return;
	let done = false;
	webSignIn.subscribe((state) => {
		if (done || state.kind === 'signingIn' || state.kind === 'terms') return;
		done = true;
		if (session.state !== null) account.setOpen(true);
	});
	let open = false;
	account.subscribe((now) => {
		if (open && !now) webSignIn.dismiss();
		open = now;
	});
}
