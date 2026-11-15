// Inviting friends to the room from the app's screens: whether the player may, which the room's
// panel and the plaza's Invite both go by; what an invite's outcome says, where the platform doesn't
// say it itself, and what copying the room's link alone says; and the plaza's note of how its
// Invite went, which shows for a few seconds under the chips, as the room's panel says it under its
// own Invite.
import type { InviteOutcome, RoomConnectionState, RoomSnapshot, Timers } from '@partydita/core';
import type { Readable } from '@partydita/game-kit';
import type { I18n } from '@partydita/ui';
import { createStore } from './gameHost/store';
import { isMember } from './roomMembers';

/** How long the plaza's note of how an invite went stays. */
export const INVITE_NOTE_MS = 6_000;

/**
 * Whether the player may invite friends to the room: as one of its members, never from its
 * audience, nor at a live room's door, before they're in. `room` is the room as the stay has it, or
 * last had it, or nothing before it first comes.
 */
export function offersInvite(
	phase: RoomConnectionState['phase'],
	room: RoomSnapshot | undefined,
): boolean {
	return phase !== 'door' && (room === undefined || isMember(room));
}

/**
 * What an invite to the room `code` says once it went: that it was copied, or the code to tell
 * friends where it failed. Nothing where the platform's dialog or the share sheet say themselves how
 * it went, nor where the player closed the sheet.
 */
export function inviteWords(
	i18n: Pick<I18n, 't'>,
	outcome: InviteOutcome | undefined,
	code: string,
): string {
	if (outcome === 'copied') return i18n.t('room.inviteCopied');
	if (outcome === 'failed') return i18n.t('room.inviteFailed', { code });
	return '';
}

/**
 * What copying the room `code`'s link alone says once it went: that it did, or the code to tell
 * friends where it couldn't.
 */
export function linkWords(i18n: Pick<I18n, 't'>, copied: boolean, code: string): string {
	return copied ? i18n.t('room.linkCopied') : i18n.t('room.linkFailed', { code });
}

/** How an invite from the plaza went, while its note shows. */
export interface InviteNote {
	readonly outcome: 'copied' | 'failed';
	/** The code of the room it invited to. */
	readonly code: string;
}

/** The plaza's note of how its Invite went, or null. */
export interface InviteNotes extends Readable<InviteNote | null> {
	/**
	 * Shows how the invite to the room `code`, sent straight from the press, went once `sent`
	 * settles, for `INVITE_NOTE_MS`, where it says anything. The last note goes at once, and an
	 * earlier press that settles meanwhile shows none.
	 */
	follow(code: string, sent: Promise<InviteOutcome>): void;
}

export function createInviteNotes(timers: Timers): InviteNotes {
	const note = createStore<InviteNote | null>(null);
	let clock: number | undefined;
	let presses = 0;

	const close = (): void => {
		if (clock !== undefined) timers.clearTimeout(clock);
		clock = undefined;
		note.set(null);
	};

	return {
		subscribe: (run) => note.subscribe(run),
		get state() {
			return note.state;
		},
		follow(code, sent) {
			const press = ++presses;
			close();
			void sent.then((outcome) => {
				if (press !== presses || (outcome !== 'copied' && outcome !== 'failed')) return;
				note.set({ outcome, code });
				clock = timers.setTimeout(close, INVITE_NOTE_MS);
			});
		},
	};
}
