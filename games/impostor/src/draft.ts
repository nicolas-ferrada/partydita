// The clue's draft: what the player types on their turn goes out as the contract asks
// (`IMPOSTOR_CLUE_DRAFT`), so that when the turn's time runs out the server takes the last one as the
// clue. It goes once the player stops typing for a moment, and on every change in the turn's last
// stretch. While the room opens again nothing goes, and back on the same turn it goes again, since
// the server may have lost it with the socket. Only the latest draft's answer says whether it was too
// long, since an older one can answer after it.
import type { ActionOutcome, ServerClock, Timers } from '@partydita/game-kit';
import { IMPOSTOR_CLUE_DRAFT } from '@partydita/protocol';
import { msLeft } from './countdown';

/** The turn as the draft follows it, from each snapshot. */
export interface DraftTurn {
	readonly round: number;
	/** In the round, from 0. */
	readonly turn: number;
	/** The room's step, which the draft carries. */
	readonly step: number;
	/** It's the player's turn. */
	readonly mine: boolean;
	/** The room is live. */
	readonly live: boolean;
	/** When the turn ends, on the server's clock, or null. */
	readonly deadline: number | null;
}

export interface ClueDraft {
	/** The turn now, on every snapshot. Another turn starts the draft over. */
	see(turn: DraftTurn): void;
	/** What the field holds now, on every change. */
	type(text: string): void;
	/** The clue went out: nothing more goes this turn. */
	stop(): void;
}

export interface ClueDraftOptions {
	/** Sends the draft for `turn`, and settles with how it went. */
	readonly send: (turn: DraftTurn, text: string) => Promise<ActionOutcome>;
	/** Whether the room found the latest draft too long even for one, as its answer comes. */
	readonly heard?: (tooLong: boolean) => void;
	readonly clock: ServerClock;
	readonly timers: Timers;
}

export function createClueDraft({ send, heard, clock, timers }: ClueDraftOptions): ClueDraft {
	let turn: DraftTurn | undefined;
	let text = '';
	// What went out last this turn, if anything did.
	let sent: string | undefined;
	// Each draft that goes out has a number, and the latest one this turn says how it went.
	let count = 0;
	let latest: number | undefined;
	let stopped = false;
	let timer: number | undefined;

	const cancel = (): void => {
		if (timer !== undefined) timers.clearTimeout(timer);
		timer = undefined;
	};

	const go = (): void => {
		cancel();
		if (!turn?.mine || !turn.live || stopped) return;
		sent = text;
		const id = ++count;
		latest = id;
		void send(turn, text).then((outcome) => {
			if (id !== latest) return;
			heard?.(!outcome.ok && outcome.why === 'refused' && outcome.code === 'clue_too_long');
		});
	};

	return {
		see(next) {
			const other = turn === undefined || turn.round !== next.round || turn.turn !== next.turn;
			const back = !other && turn?.live === false && next.live;
			if (other) {
				cancel();
				text = '';
				sent = undefined;
				latest = undefined;
				stopped = false;
			}
			turn = next;
			if (!next.mine) cancel();
			else if (back && (sent !== undefined || text !== '')) go();
		},
		type(next) {
			text = next;
			// Held while the room opens again: it goes as the room comes back.
			if (!turn?.mine || !turn.live || stopped) return;
			cancel();
			if (text === sent) return;
			const left = msLeft(turn.deadline, clock.now());
			if (left !== null && left <= IMPOSTOR_CLUE_DRAFT.finalMs) go();
			else timer = timers.setTimeout(go, IMPOSTOR_CLUE_DRAFT.pauseMs);
		},
		stop() {
			stopped = true;
			cancel();
		},
	};
}
