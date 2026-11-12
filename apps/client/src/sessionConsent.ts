// A signed-in session that doesn't carry the acceptance of the current terms, once the start has
// renewed it, since the player may have accepted on another device: "Before you play" asks once,
// after opening the app, the player's own step, or "We updated the terms", where the session
// accepted earlier ones. "Not now" leaves the player signed in, with a note that playing needs the
// terms and a press that shows them again. Nothing asks by itself again.
import type { Session, SignedIn } from '@partydita/core';
import { acceptConsent, termsChanged } from '@partydita/protocol';
import { acceptTerms, type Acceptance } from './acceptance';

/** Where asking for the terms stands. */
export type SessionConsentState =
	/** Nothing to ask: no session, one that carries the terms, or not asked yet. */
	| { readonly kind: 'idle' }
	/**
	 * "Before you play" shows, or "We updated the terms" where the session accepted earlier ones
	 * (`changed`).
	 */
	| { readonly kind: 'terms'; readonly changed: boolean }
	/** The player said "Not now": a note says playing needs the terms, a press away. */
	| { readonly kind: 'notNow' };

/** How the start's check asks for the terms. */
export type Ask =
	/** "Before you play" shows. */
	| 'ask'
	/** Only the note shows, as after "Not now": the player came for something else first. */
	| 'remind';

export interface SessionConsent {
	/** A store's subscribe: calls `run` with the state now and whenever it changes. */
	subscribe(run: (state: SessionConsentState) => void): () => void;
	readonly state: SessionConsentState;
	/**
	 * Once the start is over: asks for the terms, as `ask` says, when the session still doesn't
	 * carry them. Only the first call does anything.
	 */
	check(ask: Ask): void;
	/** The note's press: "Before you play" shows again. */
	review(): void;
	/**
	 * The server refused the player's own step for want of the current terms, which the session
	 * seemed to carry: "Before you play" shows, for a signed-in player.
	 */
	refused(): void;
	/**
	 * "Accept" on "Before you play": records the acceptance and keeps the session it answers. A
	 * session whose account no longer exists is forgotten, and the platform's sign-in, where there
	 * is one, signs the player in again. Never rejects.
	 */
	accept(): Promise<Acceptance>;
	/** "Not now" on "Before you play": the note shows instead. */
	notNow(): void;
}

export interface SessionConsentOptions {
	readonly session: Pick<Session, 'subscribe' | 'state' | 'replaceWith'>;
	/** Where the platform signs the player in by itself, signs them in again. */
	readonly signInAgain?: (() => void) | undefined;
}

const IDLE: SessionConsentState = { kind: 'idle' };
const FIRST: SessionConsentState = { kind: 'terms', changed: false };
const CHANGED: SessionConsentState = { kind: 'terms', changed: true };
const NOT_NOW: SessionConsentState = { kind: 'notNow' };

const EXPIRED: Acceptance = { kind: 'expired' };

export function createSessionConsent({
	session,
	signInAgain,
}: SessionConsentOptions): SessionConsent {
	let state: SessionConsentState = IDLE;
	let checked = false;
	const runs = new Set<(state: SessionConsentState) => void>();

	const set = (next: SessionConsentState): void => {
		if (next === state) return;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	// "We updated the terms" for a session that accepted earlier ones, else "Before you play".
	const asking = (player: SignedIn): SessionConsentState =>
		termsChanged(player.claims) ? CHANGED : FIRST;

	// Nothing to ask once the session is gone, or carries the terms, however it came to.
	session.subscribe((player) => {
		if (player === null || player.consent) set(IDLE);
	});

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: SessionConsentState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		check(ask) {
			if (checked) return;
			checked = true;
			const player = session.state;
			if (player !== null && !player.consent) set(ask === 'ask' ? asking(player) : NOT_NOW);
		},
		review() {
			const player = session.state;
			if (state.kind === 'notNow' && player !== null) set(asking(player));
		},
		refused() {
			const player = session.state;
			if (player !== null) set(asking(player));
		},
		async accept() {
			if (state.kind !== 'terms') return EXPIRED;
			const accepted = await acceptTerms(session, acceptConsent());
			if (accepted.kind === 'in') set(IDLE);
			else if (accepted.kind === 'signedOut') signInAgain?.();
			return accepted;
		},
		notNow() {
			if (state.kind === 'terms') set(NOT_NOW);
		},
	};
}
