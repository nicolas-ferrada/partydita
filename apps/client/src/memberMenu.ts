// A member's menu, on their card, from their row in the room's panel: what the player may do to
// them, each asked first, and while a game runs with them seated, saying their points still count,
// then sent to the room as an action, and how it went, and back to the choices as a question closes.
// The room decides: a refusal says why from its code, and an action with no answer may be sent
// again, which the room never does twice.
import type { ActionOutcome, MessageKey, RoomConnection } from '@partydita/core';
import {
	blockPlayer,
	removePlayer,
	reportPlayer,
	transferHost,
	type Action,
	type ReportReason,
	type RoomView,
} from '@partydita/protocol';
import type { Member } from './roomMembers';

/** What only the host may do to another member. */
export type HostAction = 'makeHost' | 'remove' | 'block';

/** What a member's menu offers. */
export type Choice = HostAction | 'report';

/**
 * What the player's menu for `member` offers, in the order it shows them: for the host, handing
 * them the role, removing them and blocking them, and for anyone, reporting them. Nothing for the
 * player themselves or a bot, which have no menu. The room still decides: one the host's role left
 * meanwhile is refused.
 */
export function choicesFor(members: readonly Member[], member: Member): readonly Choice[] {
	if (member.you || member.bot) return [];
	const host = members.some((other) => other.you && other.host);
	return host ? ['makeHost', 'remove', 'block', 'report'] : ['report'];
}

/** What the menu asks before one of the host's actions: the question, and what it means. */
export interface HostAsk {
	readonly ask: Extract<MessageKey, 'member.makeHostAsk' | 'member.removeAsk' | 'member.blockAsk'>;
	readonly means: Extract<
		MessageKey,
		| 'member.makeHostMeans'
		| 'member.removeMeans'
		| 'member.blockMeans'
		| 'member.removeMeansInGame'
		| 'member.blockMeansInGame'
	>;
}

const ASKS: Readonly<Record<HostAction, HostAsk>> = {
	makeHost: { ask: 'member.makeHostAsk', means: 'member.makeHostMeans' },
	remove: { ask: 'member.removeAsk', means: 'member.removeMeans' },
	block: { ask: 'member.blockAsk', means: 'member.blockMeans' },
};

/** While they play a game that runs, a removal or a block also says their points still count. */
const IN_GAME_ASKS: Readonly<Record<HostAction, HostAsk>> = {
	...ASKS,
	remove: { ask: 'member.removeAsk', means: 'member.removeMeansInGame' },
	block: { ask: 'member.blockAsk', means: 'member.blockMeansInGame' },
};

/**
 * What the menu asks before the host's `action` on `member`, as the room's view shows them: a game
 * runs with them seated, not only watching, or not.
 */
export function askFor(action: HostAction, view: Pick<RoomView, 'game'>, member: Member): HostAsk {
	return (view.game !== null && !member.watching ? IN_GAME_ASKS : ASKS)[action];
}

/** Why the room refused a member's action, as the menu says it. */
export type MemberRefusal = Extract<
	MessageKey,
	| 'member.gone'
	| 'member.notHost'
	| 'member.offline'
	| 'member.tooFew'
	| 'member.publicRoom'
	| 'failure.wait'
	| 'failure.unexpected'
>;

/**
 * What the room's codes say. Any other, as a reason the room doesn't know or a code this app
 * doesn't, is unexpected.
 */
const REFUSALS: Readonly<Record<string, MemberRefusal>> = {
	bad_target: 'member.gone',
	not_host: 'member.notHost',
	player_offline: 'member.offline',
	too_few_players: 'member.tooFew',
	public_room: 'member.publicRoom',
	rate_limited: 'failure.wait',
};

export function refusalOf(code: string): MemberRefusal {
	return Object.prototype.hasOwnProperty.call(REFUSALS, code)
		? (REFUSALS[code] ?? 'failure.unexpected')
		: 'failure.unexpected';
}

/** Where the menu stands: a snapshot, replaced whole by the next one. */
export type MenuStep =
	/** The member's choices. */
	| { readonly kind: 'choices' }
	/** One of the host's actions, asking first, and then on its way to the room. */
	| { readonly kind: 'confirm'; readonly action: HostAction; readonly sending: boolean }
	/** A report, asking why, and then on its way with the reason picked. */
	| { readonly kind: 'reasons'; readonly sending?: ReportReason }
	/** The report was sent. A report that repeats one says the same: the room ignores it. */
	| { readonly kind: 'reported' }
	/** The host's action is done, and the panel shows what it did: the menu closes. */
	| { readonly kind: 'done' }
	/** The room refused it, and said why. */
	| { readonly kind: 'refused'; readonly text: MemberRefusal }
	/** No answer: the room may have done it or not. Trying again sends it again. */
	| { readonly kind: 'unanswered'; readonly sending: boolean };

/** Whether an action is on its way at `step`. */
export function busyIn(step: MenuStep): boolean {
	return (
		(step.kind === 'confirm' && step.sending) ||
		(step.kind === 'reasons' && step.sending !== undefined) ||
		(step.kind === 'unanswered' && step.sending)
	);
}

export interface MemberMenu {
	/** A store's subscribe: calls `run` with the step now and on every change. */
	subscribe(run: (step: MenuStep) => void): () => void;
	readonly step: MenuStep;
	/** Whether an action is on its way, while which nothing closes the menu. */
	readonly busy: boolean;
	/** From the choices: asks to confirm the host's action, or why the report is. Sends nothing. */
	choose(choice: Choice): void;
	/** Sends the host's action the menu asked to confirm. */
	confirm(): Promise<void>;
	/** Sends the report, with the reason picked. */
	report(reason: ReportReason): Promise<void>;
	/** Sends again the action that got no answer. */
	retry(): Promise<void>;
	/**
	 * Back to the choices, from a question or what an action came to, as its dialog closes: not while
	 * an action is on its way, and nothing once the host's is done.
	 */
	back(): void;
}

export interface MemberMenuOptions {
	/** The member's id. */
	readonly member: string;
	/** Sends an action in the room. */
	readonly act: RoomConnection['act'];
	/** The host's action is done: the menu closes. */
	readonly onDone: () => void;
}

const ACTIONS: Readonly<Record<HostAction, (member: string) => Action<string>>> = {
	makeHost: transferHost,
	remove: removePlayer,
	block: blockPlayer,
};

const CHOICES: MenuStep = { kind: 'choices' };

export function createMemberMenu({ member, act, onDone }: MemberMenuOptions): MemberMenu {
	let step: MenuStep = CHOICES;
	const runs = new Set<(step: MenuStep) => void>();
	// What trying again sends, once an action got no answer.
	let again: (() => Promise<ActionOutcome>) | undefined;
	// What a done action comes to: the report says it was sent, and the host's action closes.
	let doneStep: MenuStep = { kind: 'done' };

	const set = (next: MenuStep): void => {
		step = next;
		for (const run of [...runs]) run(step);
		if (step.kind === 'done') onDone();
	};

	const settle = (outcome: ActionOutcome): void => {
		if (outcome.ok) {
			again = undefined;
			set(doneStep);
		} else if (outcome.why === 'refused') {
			again = undefined;
			set({ kind: 'refused', text: refusalOf(outcome.code) });
		} else {
			again = outcome.retry;
			set({ kind: 'unanswered', sending: false });
		}
	};

	return {
		subscribe(run) {
			// Its own entry, so that subscribing the same function twice ends only one of them.
			const entry = (value: MenuStep): void => run(value);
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
		choose(choice) {
			if (step.kind !== 'choices') return;
			set(
				choice === 'report'
					? { kind: 'reasons' }
					: { kind: 'confirm', action: choice, sending: false },
			);
		},
		async confirm() {
			if (step.kind !== 'confirm' || step.sending) return;
			const { action } = step;
			doneStep = { kind: 'done' };
			set({ kind: 'confirm', action, sending: true });
			settle(await act(ACTIONS[action](member)));
		},
		async report(reason) {
			if (step.kind !== 'reasons' || step.sending !== undefined) return;
			doneStep = { kind: 'reported' };
			set({ kind: 'reasons', sending: reason });
			settle(await act(reportPlayer(member, reason)));
		},
		async retry() {
			if (step.kind !== 'unanswered' || step.sending || again === undefined) return;
			const send = again;
			set({ kind: 'unanswered', sending: true });
			settle(await send());
		},
		back() {
			if (step.kind === 'choices' || step.kind === 'done' || busyIn(step)) return;
			again = undefined;
			set(CHOICES);
		},
	};
}
