// Where a sign-in started from the account screen brings the page back, the screen opens again once
// the sign-in is over, for a player who's in: to show the account as it is now, or why the sign-in
// failed.
import type { Session } from '@partydita/core';
import type { WebSignIn } from './webSignIn';

export interface AccountReturnOptions {
	/** The sign-in that came back, once its start has read where it said to go on to. */
	readonly webSignIn: Pick<WebSignIn, 'subscribe' | 'destination'>;
	readonly session: Pick<Session, 'state'>;
	/** Opens the account screen. */
	readonly open: () => void;
}

/**
 * Opens the account screen once the sign-in that came back to it is over: picked up, failed, or
 * answered on "Before you play", but only for a player who's in then. Once at most.
 */
export function reopenAccount({ webSignIn, session, open }: AccountReturnOptions): void {
	if (webSignIn.destination.open !== 'account') return;
	let done = false;
	webSignIn.subscribe((state) => {
		if (done || state.kind === 'signingIn' || state.kind === 'terms') return;
		done = true;
		if (session.state !== null) open();
	});
}
