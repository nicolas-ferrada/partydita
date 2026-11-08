// When a signed-in session is checked for the terms it lacks, once per page load: once the start
// is over, or, where the platform signs the player in by itself, once that sign-in first has the
// player in, a "Try again" after a start that failed included.
import type { ActivitySignIn } from './activitySignIn';
import type { Ask, SessionConsent } from './sessionConsent';

export interface ConsentCheckOptions {
	readonly consent: Pick<SessionConsent, 'check'>;
	/** Settles once the start's renewal, and the sign-in that came back, if any, are over. */
	readonly started: Promise<unknown>;
	/** Where the platform signs the player in by itself, that sign-in. */
	readonly signIn: Pick<ActivitySignIn, 'subscribe'> | undefined;
	/** How the check asks. */
	readonly ask: Ask;
}

/**
 * Checks the session for the terms when it's known to be alive. Where the platform signs the
 * player in by itself, that's when its sign-in has them in, which may take a press; elsewhere, once
 * the start is over. The check itself does something only the first time.
 */
export function checkConsentAfterStart({
	consent,
	started,
	signIn,
	ask,
}: ConsentCheckOptions): void {
	if (signIn === undefined) {
		void started.then(() => consent.check(ask));
		return;
	}
	signIn.subscribe((state) => {
		if (state.kind === 'in') consent.check(ask);
	});
}
