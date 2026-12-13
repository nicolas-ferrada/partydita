// The host's list of the room's audience, from the room's panel: who asked to play, then the
// audience's top, with what the host may do to each of them, and the host's door option. Each is an
// action the room decides on: inviting and the door option go at once, and blocking asks first. A
// refusal says why from its code, and one with no answer may be sent again, which the room never
// does twice. Who's in the audience, its places and the invitation are read from the room's view,
// never worked out here.
import type { ActionOutcome, MessageKey, RoomConnection } from '@partydita/core';
import {
	audienceInviteEndsAt,
	blockPlayer,
	inviteToPlay,
	setAudienceFirst,
	type Action,
	type AudienceInvite,
	type RoomAudience,
	type RoomView,
} from '@partydita/protocol';

/** Someone in the audience, as a row of the list shows them. */
export interface AudienceRow {
	readonly id: string;
	/** Their name as the room shows it. */
	readonly name: string;
	/** Their avatar key, or null for the initial: the view gives one only with a raised hand. */
	readonly avatar: string | null;
	/** Their points in this room, where the audience's top has them, or 0. */
	readonly points: number;
}

/**
 * Who asked to play, first come first, and then the audience's top without them, as the room's view
 * gives them.
 */
export function rowsOf(audience: RoomAudience): {
	readonly hands: readonly AudienceRow[];
	readonly top: readonly AudienceRow[];
} {
	const points = new Map(audience.top.map((leader) => [leader.id, leader.points]));
	const raised = new Set(audience.hands.map((hand) => hand.id));
	return {
		hands: audience.hands.map(({ id, name, avatar }) => ({
			id,
			name,
			avatar,
			points: points.get(id) ?? 0,
		})),
		top: audience.top
			.filter((leader) => !raised.has(leader.id))
			.map(({ id, name, points }) => ({ id, name, avatar: null, points })),
	};
}

/** Why the host can't invite now, as the list says it. */
export type NoInvite = Extract<MessageKey, 'roomAudience.noSeat' | 'roomAudience.afterGame'>;

/**
 * Whether the host may invite someone now: while no game runs, and the room has a place to give,
 * as its view counts them. Otherwise, why not. The room still decides.
 */
export function invitesNow(
	view: Pick<RoomView, 'game' | 'audience'>,
): { readonly invites: true } | { readonly invites: false; readonly why: NoInvite } {
	if (view.game !== null) return { invites: false, why: 'roomAudience.afterGame' };
	if (view.audience.seats <= 0) return { invites: false, why: 'roomAudience.noSeat' };
	return { invites: true };
}

/**
 * The invitation the view names, until its time is over on the server's clock, or while the clock
 * isn't known yet. Accepting it is still the room's to decide.
 */
export function freshInvite(
	audience: RoomAudience,
	now: number | null,
): AudienceInvite | undefined {
	const { invite } = audience;
	if (invite === null) return undefined;
	return now === null || now < audienceInviteEndsAt(invite) ? invite : undefined;
}

/** Why the room refused one of the list's actions, as the list says it. */
export type AudienceRefusal = Extract<
	MessageKey,
	| 'member.notHost'
	| 'member.tooFew'
	| 'roomAudience.publicRoom'
	| 'roomAudience.gone'
	| 'roomAudience.afterGame'
	| 'roomAudience.noSeat'
	| 'failure.wait'
	| 'failure.unexpected'
>;

/**
 * What the room's codes say. Any other, as one for an option that isn't on or off, or a code this
 * app doesn't know, is unexpected.
 */
const REFUSALS: Readonly<Record<string, AudienceRefusal>> = {
	not_host: 'member.notHost',
	bad_target: 'roomAudience.gone',
	game_running: 'roomAudience.afterGame',
	no_seat: 'roomAudience.noSeat',
	too_few_players: 'member.tooFew',
	public_room: 'roomAudience.publicRoom',
	rate_limited: 'failure.wait',
};

export function refusalOf(code: string): AudienceRefusal {
	// Only its own keys: a `constructor` code mustn't find Object's.
	return Object.prototype.hasOwnProperty.call(REFUSALS, code)
		? (REFUSALS[code] ?? 'failure.unexpected')
		: 'failure.unexpected';
}

/** One of the host's actions from the list that goes at once. */
export type ListAction =
	| { readonly kind: 'invite'; readonly player: string }
	| { readonly kind: 'first'; readonly on: boolean };

/** What the list says of the last action, until the next one. */
export type ListNote =
	/** The room refused it, and said why. */
	| { readonly kind: 'refused'; readonly text: AudienceRefusal }
	/** No answer: the room may have done it or not. Trying again sends it again. */
	| { readonly kind: 'unanswered'; readonly sending: boolean };

/** Where the list stands: a snapshot, replaced whole by the next one. */
export type ListStep =
	/** The list, with the action on its way, if any, and what the last one came to. */
	| { readonly kind: 'list'; readonly sending?: ListAction; readonly note?: ListNote }
	/** Blocking someone, asking first, and then on its way to the room. */
	| {
			readonly kind: 'confirm';
			readonly player: string;
			readonly name: string;
			readonly sending: boolean;
	  };

/** Whether an action is on its way at `step`. */
export function busyIn(step: ListStep): boolean {
	return step.kind === 'confirm'
		? step.sending
		: step.sending !== undefined || (step.note?.kind === 'unanswered' && step.note.sending);
}

export interface AudienceList {
	/** A store's subscribe: calls `run` with the step now and on every change. */
	subscribe(run: (step: ListStep) => void): () => void;
	readonly step: ListStep;
	/** Whether an action is on its way, while which no other goes, and nothing closes the list. */
	readonly busy: boolean;
	/** Offers a seat to someone in the audience. */
	invite(player: string): Promise<void>;
	/** Turns the door option on or off. */
	setFirst(on: boolean): Promise<void>;
	/** Asks to confirm blocking someone in the audience. Sends nothing. */
	block(player: string, name: string): void;
	/** Back to the list from asking, with nothing sent. */
	cancel(): void;
	/** Sends the block the list asked to confirm. */
	confirm(): Promise<void>;
	/** Sends again the action that got no answer. */
	retry(): Promise<void>;
}

export interface AudienceListOptions {
	/** Sends an action in the room. */
	readonly act: RoomConnection['act'];
}

const LIST: ListStep = { kind: 'list' };

export function createAudienceList({ act }: AudienceListOptions): AudienceList {
	let step: ListStep = LIST;
	const runs = new Set<(step: ListStep) => void>();
	// What trying again sends, once an action got no answer.
	let again: (() => Promise<ActionOutcome>) | undefined;

	const set = (next: ListStep): void => {
		step = next;
		for (const run of [...runs]) run(step);
	};

	const settle = (outcome: ActionOutcome): void => {
		if (outcome.ok) {
			again = undefined;
			set(LIST);
		} else if (outcome.why === 'refused') {
			again = undefined;
			set({ kind: 'list', note: { kind: 'refused', text: refusalOf(outcome.code) } });
		} else {
			again = outcome.retry;
			set({ kind: 'list', note: { kind: 'unanswered', sending: false } });
		}
	};

	// From the list, with nothing on its way: one of the actions that go at once.
	const send = async (sending: ListAction, action: Action<string>): Promise<void> => {
		if (step.kind !== 'list' || busyIn(step)) return;
		set({ kind: 'list', sending });
		settle(await act(action));
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: ListStep): void => run(value);
			runs.add(entry);
			entry(step);
			return () => {
				runs.delete(entry);
			};
		},
		get step() {
			return step;
		},
		get busy() {
			return busyIn(step);
		},
		invite(player) {
			return send({ kind: 'invite', player }, inviteToPlay(player));
		},
		setFirst(on) {
			return send({ kind: 'first', on }, setAudienceFirst(on));
		},
		block(player, name) {
			if (step.kind !== 'list' || busyIn(step)) return;
			set({ kind: 'confirm', player, name, sending: false });
		},
		cancel() {
			if (step.kind === 'confirm' && !step.sending) set(LIST);
		},
		async confirm() {
			if (step.kind !== 'confirm' || step.sending) return;
			const { player, name } = step;
			set({ kind: 'confirm', player, name, sending: true });
			settle(await act(blockPlayer(player)));
		},
		async retry() {
			if (step.kind !== 'list' || busyIn(step) || again === undefined) return;
			const resend = again;
			set({ kind: 'list', note: { kind: 'unanswered', sending: true } });
			settle(await resend());
		},
	};
}
