// Signing in with Discord or Google where the platform sends the whole page to the provider and
// back, as a browser does. A press starts it with the session there is, so that a guest becomes
// the account or merges into it, and the page leaves for the provider. The page that comes back
// reads how it went once, as it starts: the session is picked up, an account that hasn't accepted
// the terms waits on "Before you play", and a failure says why where the sign-in started, with
// "Try again" where picking the session up may still work. Nothing runs again without a press.
import {
	ApiError,
	describeErrorCode,
	describeFailure,
	type Failure,
	type MessageKey,
	type OwnCode,
	type Session,
	type SignInRedirect,
} from '@partydita/core';
import {
	acceptPendingSignIn,
	cancelPendingSignIn,
	HANDOFF_ERROR_CODES,
	LOGIN_ERROR_CODES,
	pickUpWebSignIn,
	startWebSignIn,
	WEB_SIGN_IN_START_ERROR_CODES,
	type ApiRequest,
	type Arrival,
	type LoginErrorCode,
	type LoginReturn,
	type OAuthRedirect,
	type OAuthStart,
	type WebSignInProvider,
	type WebSignInStartErrorCode,
} from '@partydita/protocol';
import { acceptTerms, type Acceptance } from './acceptance';
import type { Step } from './maintenance';

/** Why a sign-in by redirect failed, as the screen it started from says it. */
export type WebSignInFailure = Extract<
	MessageKey,
	| 'signIn.expired'
	| 'signIn.accountInUse'
	| 'signIn.failed'
	| 'signIn.rateLimited'
	| 'signIn.discordUnavailable'
	| 'signIn.googleUnavailable'
	| 'signIn.signedOut'
	| 'failure.unexpected'
	| 'failure.offline'
	| 'failure.wait'
>;

/** A failure that shows where the action was, as `describeFailure` tells it. */
type Note = Extract<Failure, { kind: 'note' }>;

/** Where the sign-in that came back stands. */
export type WebSignInState =
	/** Nothing on its way, and nothing to say. */
	| { readonly kind: 'idle' }
	/** Picking up the session the sign-in left: the plaza is there meanwhile. */
	| { readonly kind: 'signingIn' }
	/** The account hasn't accepted the current terms: "Before you play" shows. */
	| { readonly kind: 'terms' }
	/** It failed, and why, until the player starts another sign-in, or it's dismissed. */
	| { readonly kind: 'failed'; readonly text: WebSignInFailure; readonly retry?: false }
	/**
	 * Picking up the session failed with no connection or something unexpected, and why, with
	 * "Try again" (`pickUpAgain`), until the player presses it, starts another sign-in, or it's
	 * dismissed.
	 */
	| { readonly kind: 'failed'; readonly text: Note['text']; readonly retry: true };

/** What a press that starts a sign-in came to. */
export type Departure =
	/** The page is on its way to the provider. */
	| { readonly kind: 'leaving' }
	/** The server is in maintenance: its screen shows, and its "Try again" presses again. */
	| { readonly kind: 'maintenance' }
	/** The server won't start it, and why. */
	| { readonly kind: 'refused'; readonly text: WebSignInFailure }
	/** A failure any call can meet, shown where the button is. */
	| Extract<Failure, { kind: 'note' }>;

/**
 * Where the sign-in that came back said to go on to, an invite's room or the account screen, or
 * the account screen a page from no sign-in was opened with.
 */
export type Destination = Omit<LoginReturn, 'outcome'>;

export interface WebSignIn {
	/** A store's subscribe: calls `run` with the state now and whenever it changes. */
	subscribe(run: (state: WebSignInState) => void): () => void;
	readonly state: WebSignInState;
	/** Where the sign-in that came back said to go on to, read as `start` is called. */
	readonly destination: Destination;
	/**
	 * Reads how the sign-in that sent the page back went, as the page starts, and goes on from
	 * there. Only the first call does it, and it never rejects.
	 */
	start(): Promise<void>;
	/**
	 * "Try again" under a failure to pick up the session that offers it: picks it up once more,
	 * as it may still be waiting. Anything else does nothing, and it never rejects.
	 */
	pickUpAgain(): Promise<void>;
	/**
	 * The screen that showed why the sign-in failed is done with it: nothing is said any more, and
	 * its "Try again" goes too. Anything else stays as it is.
	 */
	dismiss(): void;
	/**
	 * Starts a sign-in with `provider`, with the session there is, and sends the whole page to the
	 * provider: as `start` says, to link it to the signed-in account, or to come back to a room or
	 * the account screen. What the last sign-in said goes. Never rejects.
	 */
	signInWith(provider: WebSignInProvider, start?: OAuthStart): Promise<Departure>;
	/**
	 * "Accept" on "Before you play": finishes the sign-in that waits, with the terms the player
	 * accepts. One that ran out fails, for the player to start again. Never rejects.
	 */
	accept(): Promise<Acceptance>;
	/** "Not now" on "Before you play": the sign-in that waits is dropped, and nothing is said. */
	notNow(): void;
}

export interface WebSignInOptions {
	readonly session: Pick<Session, 'state' | 'send' | 'renew' | 'replaceWith'>;
	/** The platform's way to the provider and back. */
	readonly redirect: SignInRedirect;
	/** Where the player plays and the source of the link that brought them, which "Accept" sends. */
	readonly arrival: Arrival;
	/** A step met the server's maintenance: its screen shows, and its "Try again" runs `step` again. */
	readonly onMaintenance: (step: Step) => void;
}

const IDLE: WebSignInState = { kind: 'idle' };
const SIGNING_IN: WebSignInState = { kind: 'signingIn' };
const TERMS: WebSignInState = { kind: 'terms' };
const failed = (text: WebSignInFailure): WebSignInState => ({ kind: 'failed', text });

const LEAVING: Departure = { kind: 'leaving' };
const EXPIRED: Acceptance = { kind: 'expired' };

// The player said no at the provider, which needs nothing said.
const DENIED = 'login_denied' satisfies LoginErrorCode;

/**
 * What each code a sign-in comes back with says, but the one that needs nothing, and its
 * `too_many_*`, which waits as any other does.
 */
const RETURN_FAILURES: Record<Exclude<OwnCode<LoginErrorCode>, typeof DENIED>, WebSignInFailure> = {
	login_expired: 'signIn.expired',
	account_in_use: 'signIn.accountInUse',
	bad_code: 'signIn.failed',
	missing_code: 'signIn.failed',
	bad_google_token: 'signIn.failed',
	discord_exchange_failed: 'signIn.failed',
	discord_rate_limited: 'signIn.rateLimited',
	discord_user_failed: 'signIn.failed',
	discord_not_configured: 'signIn.discordUnavailable',
	google_failed: 'signIn.failed',
	google_not_configured: 'signIn.googleUnavailable',
	session_revoked: 'signIn.signedOut',
	profile_failed: 'signIn.failed',
	internal: 'failure.unexpected',
};

/**
 * What the start's own codes say. Linking without an account and a session that still doesn't
 * work once renewed are unexpected: the account screen offers linking only to an account.
 */
const START_REFUSALS: Record<OwnCode<WebSignInStartErrorCode>, WebSignInFailure> = {
	link_needs_account: 'failure.unexpected',
	unauthorized: 'failure.unexpected',
	google_not_configured: 'signIn.googleUnavailable',
};

const UNAUTHORIZED = 'unauthorized' satisfies WebSignInStartErrorCode;

export function createWebSignIn({
	session,
	redirect,
	arrival,
	onMaintenance,
}: WebSignInOptions): WebSignIn {
	let state: WebSignInState = IDLE;
	let destination: Destination = {};
	const runs = new Set<(state: WebSignInState) => void>();

	const set = (next: WebSignInState): void => {
		if (next === state) return;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	/**
	 * Sends the start with the session there is. One the server says no longer works is renewed,
	 * which forgets it when it's dead, and the start goes once more with what's left. Renewing,
	 * rather than forgetting it at once, keeps a guest whose session only ran past its `exp`,
	 * whose profile would otherwise be lost for good.
	 */
	const send = async (request: ApiRequest<OAuthRedirect, WebSignInStartErrorCode>) => {
		const sent = session.state !== null;
		try {
			return await session.send(request);
		} catch (error) {
			if (!(sent && error instanceof ApiError && error.code === UNAUTHORIZED)) throw error;
		}
		await session.renew();
		return session.send(request);
	};

	/**
	 * Picks up the session the sign-in left, which the maintenance screen's "Try again" repeats,
	 * and so does the one a failure with no connection or something unexpected offers.
	 */
	const pickUp = async (): Promise<void> => {
		set(SIGNING_IN);
		try {
			await session.replaceWith(pickUpWebSignIn());
			set(IDLE);
		} catch (error) {
			const failure = describeFailure(error, HANDOFF_ERROR_CODES);
			// Still signing in while the screen covers everything.
			if (failure.kind === 'maintenance') onMaintenance(pickUp);
			else if (failure.kind === 'own') set(failed('signIn.expired'));
			else if (failure.retry) set({ kind: 'failed', text: failure.text, retry: true });
			else set(failed(failure.text));
		}
	};

	/** What a sign-in that came back with `code` says. */
	const fail = (code: string): void => {
		const failure = describeErrorCode(code, LOGIN_ERROR_CODES);
		// Its "Try again" has nothing to repeat: the player starts another sign-in once it's over.
		if (failure.kind === 'maintenance') onMaintenance(() => {});
		else if (failure.kind === 'note') set(failed(failure.text));
		else if (failure.code !== DENIED) set(failed(RETURN_FAILURES[failure.code]));
	};

	let started: Promise<void> | undefined;

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: WebSignInState): void => run(value);
			runs.add(entry);
			entry(state);
			return () => {
				runs.delete(entry);
			};
		},
		get state() {
			return state;
		},
		get destination() {
			return destination;
		},
		start() {
			started ??= (async () => {
				const back = redirect.takeReturn();
				if (back === undefined) return;
				const { outcome, ...rest } = back;
				destination = rest;
				if (outcome?.kind === 'signed-in') await pickUp();
				else if (outcome?.kind === 'consent-required') set(TERMS);
				else if (outcome?.kind === 'failed') fail(outcome.error);
			})();
			return started;
		},
		async pickUpAgain() {
			// Picking up already sets it signing in, so a press while one is on its way does nothing.
			if (state.kind === 'failed' && state.retry) await pickUp();
		},
		dismiss() {
			if (state.kind === 'failed') set(IDLE);
		},
		async signInWith(provider, start = {}) {
			if (state.kind === 'failed') set(IDLE);
			try {
				const { url } = await send(startWebSignIn(provider, start));
				redirect.go(url);
				return LEAVING;
			} catch (error) {
				const failure = describeFailure(error, WEB_SIGN_IN_START_ERROR_CODES);
				if (failure.kind !== 'own') return failure;
				return { kind: 'refused', text: START_REFUSALS[failure.code] };
			}
		},
		async accept() {
			if (state.kind !== 'terms') return EXPIRED;
			// On the web, the sign-in that waits is in a cookie, not in a token here.
			const accepted = await acceptTerms(session, acceptPendingSignIn(undefined, arrival));
			if (accepted.kind === 'in') set(IDLE);
			else if (accepted.kind === 'expired') set(failed('signIn.expired'));
			return accepted;
		},
		notNow() {
			if (state.kind !== 'terms') return;
			set(IDLE);
			// The server forgets the sign-in that waits. Nothing waits for it, and a failure leaves
			// nothing to do: it runs out by itself.
			session.send(cancelPendingSignIn()).catch(() => {});
		},
	};
}
