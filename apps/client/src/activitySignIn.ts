// Where the platform signs the player in by itself, as Discord's Activity does with the player's
// Discord account: at start, the session kept on the device is renewed first, and with none, or a
// dead one, the platform's code signs the player in. An account that hasn't accepted the terms
// waits on "Before you play", its pending sign-in kept here only, in memory. After the start,
// nothing runs again without a press.
import {
	ApiError,
	describeFailure,
	type MessageKey,
	type PlatformSignIn,
	type Session,
} from '@partydita/core';
import {
	acceptPendingSignIn,
	DISCORD_ACTIVITY_ERROR_CODES,
	signInWithDiscordActivity,
	type DiscordActivityErrorCode,
} from '@partydita/protocol';
import { acceptTerms, type Acceptance } from './acceptance';
import type { Step } from './maintenance';

/** Why the sign-in stopped, as the screen's bar says it, over "Try again". */
export type SignInFailure = Extract<
	MessageKey,
	| 'signIn.declined'
	| 'signIn.failed'
	| 'signIn.rateLimited'
	| 'failure.unexpected'
	| 'failure.offline'
	| 'failure.wait'
>;

/** Where the sign-in stands. */
export type SignInState =
	/** Renewing the session, or signing in: the plaza is there meanwhile. */
	| { readonly kind: 'signingIn' }
	/** Signed in: the session has the player. */
	| { readonly kind: 'in' }
	/** The account hasn't accepted the current terms: "Before you play" shows. */
	| { readonly kind: 'terms' }
	/** The player chose "Not now": playing needs the terms, which a press shows again. */
	| { readonly kind: 'notNow' }
	/** The session was forgotten after the start: a press signs in again. */
	| { readonly kind: 'out' }
	/** The sign-in stopped, and why: a press tries again. */
	| { readonly kind: 'failed'; readonly text: SignInFailure };

export interface ActivitySignIn {
	/** A store's subscribe: calls `run` with the state now and whenever it changes. */
	subscribe(run: (state: SignInState) => void): () => void;
	readonly state: SignInState;
	/** Signs the player in, as the page starts. Only the first call does it, and it never rejects. */
	start(): Promise<void>;
	/**
	 * Signs the player in again, on a press: "Try again", or after "Not now" or a forgotten session.
	 * A press while a sign-in is on its way does nothing. It never rejects.
	 */
	retry(): Promise<void>;
	/**
	 * "Accept" on "Before you play": finishes the pending sign-in with the terms the player accepts.
	 * A pending sign-in that ran out starts the sign-in again. Never rejects.
	 */
	accept(): Promise<Acceptance>;
	/** "Not now" on "Before you play": the pending sign-in is dropped. */
	notNow(): void;
}

export interface ActivitySignInOptions {
	readonly session: Pick<Session, 'subscribe' | 'state' | 'start' | 'renew' | 'replaceWith'>;
	/** The platform's own sign-in, which gives the code. */
	readonly platform: PlatformSignIn;
	/** A step met the server's maintenance: its screen shows, and its "Try again" runs `step` again. */
	readonly onMaintenance: (step: Step) => void;
}

const SIGNING_IN: SignInState = { kind: 'signingIn' };
const IN: SignInState = { kind: 'in' };
const TERMS: SignInState = { kind: 'terms' };
const NOT_NOW: SignInState = { kind: 'notNow' };
const OUT: SignInState = { kind: 'out' };
const failed = (text: SignInFailure): SignInState => ({ kind: 'failed', text });

const EXPIRED: Acceptance = { kind: 'expired' };

// What the sign-in's own codes say. Any other is unexpected: a code the app sent wrong, or an
// environment without the sign-in.
const FAILURES: Partial<Record<DiscordActivityErrorCode, SignInFailure>> = {
	discord_exchange_failed: 'signIn.failed',
	discord_rate_limited: 'signIn.rateLimited',
	discord_user_failed: 'signIn.failed',
	profile_failed: 'signIn.failed',
};

// The code that asks for a new code from the platform: Discord refused this one, expired or used.
const CODE_REFUSED = 'discord_exchange_failed' satisfies DiscordActivityErrorCode;

export function createActivitySignIn({
	session,
	platform,
	onMaintenance,
}: ActivitySignInOptions): ActivitySignIn {
	let state: SignInState = SIGNING_IN;
	// The pending sign-in's token, for "Accept": only here, never stored, shown or logged.
	let pending: string | undefined;
	let running = false;
	const runs = new Set<(state: SignInState) => void>();

	const set = (next: SignInState): void => {
		if (next === state) return;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	/** What a failure leaves the sign-in at, the maintenance screen's "Try again" included. */
	const stopped = (error: unknown): SignInState => {
		const failure = describeFailure(error, DISCORD_ACTIVITY_ERROR_CODES);
		if (failure.kind === 'maintenance') {
			// The screen covers everything until its "Try again" signs in again.
			onMaintenance(retry);
			return SIGNING_IN;
		}
		if (failure.kind === 'note') return failed(failure.text);
		return failed(FAILURES[failure.code] ?? 'failure.unexpected');
	};

	/** Signs in with a code from the platform, and with a second one if Discord refused the first. */
	const signInWithCode = async (): Promise<SignInState> => {
		for (let refused = 0; ; refused += 1) {
			const authorization = await platform.authorize();
			if (authorization.kind === 'declined') return failed('signIn.declined');
			try {
				// Discord's own token in the answer is never read or kept: the app has no use for it.
				await session.replaceWith(signInWithDiscordActivity(authorization.code));
				return IN;
			} catch (error) {
				if (error instanceof ApiError && error.code === 'consent_required' && error.pending) {
					pending = error.pending;
					return TERMS;
				}
				if (!(error instanceof ApiError && error.code === CODE_REFUSED && refused === 0))
					throw error;
			}
		}
	};

	const attempt = async (renew: () => Promise<boolean>): Promise<SignInState> => {
		try {
			// A session kept on the device counts only once the server says it's alive.
			if (session.state !== null && (await renew())) return IN;
			return await signInWithCode();
		} catch (error) {
			return stopped(error);
		}
	};

	const signIn = async (renew: () => Promise<boolean>): Promise<void> => {
		if (running) return;
		running = true;
		pending = undefined;
		set(SIGNING_IN);
		const next = await attempt(renew);
		running = false;
		set(next);
	};

	const retry = (): Promise<void> => signIn(() => session.renew());

	session.subscribe((player) => {
		if (player === null && state.kind === 'in') set(OUT);
	});

	let started: Promise<void> | undefined;

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: SignInState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		start() {
			// The start's own renewal, shared with whoever else asks for it.
			started ??= signIn(() => session.start());
			return started;
		},
		retry,
		async accept() {
			const token = pending;
			if (token === undefined) return EXPIRED;
			const accepted = await acceptTerms(session, acceptPendingSignIn(token));
			if (accepted.kind === 'in') {
				pending = undefined;
				set(IN);
			} else if (accepted.kind === 'expired' && pending === token) void retry();
			return accepted;
		},
		notNow() {
			if (state.kind !== 'terms') return;
			// The pending sign-in is only dropped: the server keeps nothing of it.
			pending = undefined;
			set(NOT_NOW);
		},
	};
}
