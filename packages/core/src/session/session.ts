// The player's session: who is signed in, kept on the device, renewed when the server's API says,
// and sent with every call that takes it.
import {
	ProtocolError,
	refreshSession,
	type ApiRequest,
	type AuthResult,
} from '@partydita/protocol';
import type { ApiClient } from '../api/client';
import type { Capability } from '../capability';
import type { SessionStore } from '../identity';
import { endsSession, renewalDueForTicket, renewsAfter, revokesSession } from './renewal';
import { signedIn, type SignedIn } from './signedIn';

/** The session now: the signed-in player, or null when there's none. */
export type SessionState = SignedIn | null;

export interface Session {
	/** A store's subscribe: calls `run` with the session now and whenever it changes. */
	subscribe(run: (state: SessionState) => void): () => void;
	readonly state: SessionState;
	/**
	 * Renews the session kept on the device, as every start does. Settles with whether there's a
	 * session then: false when there was none, or when the server said it's dead and the device
	 * forgot it. Rejects as `send` does when the renewal can't tell, and the session stays. The
	 * same promise on every call.
	 */
	start(): Promise<boolean>;
	/**
	 * Renews the session again, as `start` does, for a "Try again" once the start's renewal couldn't
	 * tell. A renewal of the same session already on its way is shared, not sent again.
	 */
	renew(): Promise<boolean>;
	/**
	 * Sends a call, with the session when it takes one, and rejects as the API client does. A
	 * generic `401 unauthorized` renews the session once and retries the call once. Calls that get
	 * one together share that renewal. A `session_revoked` forgets the session: its account no
	 * longer exists.
	 */
	send<Response, Code extends string>(request: ApiRequest<Response, Code>): Promise<Response>;
	/**
	 * Sends a call whose answer is a new session, a sign-in's or an account change's, and keeps it
	 * in place of the current one, unless the player logged out on this device meanwhile. With
	 * `after`, an account change sent with that new session before anything keeps it, as a new
	 * guest's character, the session that change answers is kept instead, so that nothing sees the
	 * account before it; where the change fails, the first one is kept, as without it. Resolves with
	 * the first call's answer.
	 */
	replaceWith<Result extends AuthResult, Code extends string>(
		request: ApiRequest<Result, Code>,
		after?: ApiRequest<AuthResult, string>,
	): Promise<Result>;
	/**
	 * Before asking for a room ticket: renews the session when too little is left before its `exp`
	 * (`TICKET_RENEWAL_MARGIN_MS`). Settles with whether there's a session then, and rejects as
	 * `start` does.
	 */
	renewBeforeTicket(): Promise<boolean>;
	/** Logs out on this device: forgets the session, and drops any renewal still on its way. */
	logOut(): void;
}

export interface SessionOptions {
	readonly api: ApiClient;
	/** Where the platform keeps the session token. Without it, a session lasts as long as the page. */
	readonly identity: Capability<SessionStore>;
	/** The time now, in milliseconds since the epoch. */
	readonly now?: () => number;
}

/** The session, starting as the one the device kept, if any, says. It sends nothing until asked. */
export function createSession({ api, identity, now = Date.now }: SessionOptions): Session {
	const device = identity.available ? identity : undefined;
	// Only here, never in the state that screens read.
	let token: string | undefined;
	let state: SessionState = null;
	const saved = device?.savedSession();
	if (saved !== undefined) {
		const player = signedIn(saved);
		if (player) {
			token = saved;
			state = player;
		} else {
			// Not a session: there's nothing to renew.
			device?.forgetSession();
		}
	}

	const runs = new Set<(state: SessionState) => void>();
	const set = (nextToken: string | undefined, next: SessionState): void => {
		token = nextToken;
		state = next;
		// A subscriber may end itself or another while they're called.
		for (const run of [...runs]) run(state);
	};

	const keep = (result: AuthResult): void => {
		const player = signedIn(result.session, result.user);
		if (!player) throw new ProtocolError('body.session', 'a session token');
		device?.saveSession(result.session);
		set(result.session, player);
	};

	const forget = (): void => {
		device?.forgetSession();
		set(undefined, null);
	};

	// The logouts on this device so far: a new session from a call sent before one is dropped.
	let logouts = 0;

	const renewOnce = async (sent: string): Promise<boolean> => {
		let result: AuthResult;
		try {
			result = await api.send(refreshSession(), sent);
		} catch (error) {
			if (!endsSession(error)) throw error;
			// Dead: forgotten, unless another session replaced it meanwhile.
			if (token === sent) forget();
			return token !== undefined;
		}
		// Dropped when the player logged out meanwhile, or another session replaced this one.
		if (token === sent) keep(result);
		return token !== undefined;
	};

	// The renewal on its way, shared by everyone who asks for one of the same session.
	let renewing: { readonly token: string; readonly done: Promise<boolean> } | undefined;

	const renew = (): Promise<boolean> => {
		const sent = token;
		if (sent === undefined) return Promise.resolve(false);
		if (renewing?.token === sent) return renewing.done;
		const done = renewOnce(sent).finally(() => {
			if (renewing?.done === done) renewing = undefined;
		});
		renewing = { token: sent, done };
		return done;
	};

	/**
	 * Sends a call that takes the session with `sent`, and forgets that session when the call says
	 * its account no longer exists, unless another session replaced it meanwhile.
	 */
	const sendWith = async <Response, Code extends string>(
		request: ApiRequest<Response, Code>,
		sent: string | undefined,
	): Promise<Response> => {
		try {
			return await api.send(request, sent);
		} catch (error) {
			if (sent !== undefined && token === sent && revokesSession(error)) forget();
			throw error;
		}
	};

	const send = async <Response, Code extends string>(
		request: ApiRequest<Response, Code>,
	): Promise<Response> => {
		if (request.session === 'none') return api.send(request);
		const sent = token;
		try {
			return await sendWith(request, sent);
		} catch (error) {
			if (sent === undefined || !renewsAfter(request, error)) throw error;
			// A call that failed the same way may have renewed it already, or a sign-in replaced it.
			if (token === sent) await renew();
			if (token === undefined || token === sent) throw error;
			return sendWith(request, token);
		}
	};

	let started: Promise<boolean> | undefined;

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: SessionState): void => run(value);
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
			started ??= renew();
			return started;
		},
		renew,
		send,
		async replaceWith(request, after) {
			const before = logouts;
			const result = await send(request);
			const changed =
				after &&
				(await api.send(after, result.session).then(
					(next) => (signedIn(next.session, next.user) ? next : undefined),
					() => undefined,
				));
			if (logouts === before) keep(changed ?? result);
			return result;
		},
		async renewBeforeTicket() {
			if (state === null) return false;
			return renewalDueForTicket(state.claims, now()) ? renew() : true;
		},
		logOut() {
			logouts += 1;
			forget();
		},
	};
}
