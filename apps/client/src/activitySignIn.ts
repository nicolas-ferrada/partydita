// Where the platform signs the player in by itself, as Discord's Activity does with the player's
// Discord account: at start, the session kept on the device is renewed first, and with none, or a
// dead one, the platform's code signs the player in. An account that hasn't accepted the terms
// waits on "Before you play", its pending sign-in kept here only, in memory. Where the platform
// opens the player's account on it, as Discord's list of who has the Activity open needs, a sign-in
// by code hands it the platform's token from its answer, and a player who got in without one, by
// the renewal or by accepting the terms, gets one by one more sign-in by code, quietly, once. After
// that, nothing runs again without a press.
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
	type Arrival,
	type DiscordActivityErrorCode,
	type DiscordActivityLogin,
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
	/** Where the player plays and the source of the link that brought them, which "Accept" sends. */
	readonly arrival: Arrival;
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
	arrival,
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

	// Whether a sign-in by code handed the platform its token in this page, and whether the quiet one
	// that fetches it is on its way.
	let opened = false;
	let fetching = false;

	/**
	 * Hands the platform its own token from a sign-in's answer, where it opens the player's account
	 * with it. The token goes nowhere else: never kept here, shown or logged.
	 */
	const openAccount = (login: DiscordActivityLogin): void => {
		if (!platform.account.available) return;
		opened = true;
		platform.account.authenticate(login.discordAccessToken);
	};

	/**
	 * Where the platform opens the player's account and they got in without its token, as by the
	 * renewal or by accepting the terms, which don't answer one, one more sign-in by code fetches it,
	 * quietly: nothing on screen changes, whatever comes of it, and a failure leaves the platform
	 * without it, so that what needs the account says it couldn't.
	 */
	const fetchToken = async (): Promise<void> => {
		if (!platform.account.available || opened || fetching) return;
		fetching = true;
		try {
			const authorization = await platform.authorize();
			if (authorization.kind === 'code') {
				openAccount(await session.replaceWith(signInWithDiscordActivity(authorization.code)));
			}
		} catch {
			// Nothing to do: the player is in, and the reason holds nothing to act on.
		} finally {
			fetching = false;
		}
	};

	/** Signs in with a code from the platform, and with a second one if Discord refused the first. */
	const signInWithCode = async (): Promise<SignInState> => {
		for (let refused = 0; ; refused += 1) {
			const authorization = await platform.authorize();
			if (authorization.kind === 'declined') return failed('signIn.declined');
			try {
				openAccount(await session.replaceWith(signInWithDiscordActivity(authorization.code)));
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
		if (next === IN) void fetchToken();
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
			const accepted = await acceptTerms(session, acceptPendingSignIn(token, arrival));
			if (accepted.kind === 'in') {
				pending = undefined;
				set(IN);
				void fetchToken();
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
