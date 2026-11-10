// The player's answer to the question on screen, as their screen shows it: their tap at once, then
// the option the room holds, from their own private view, as game-kit's shown choice has it, so that
// an answer the room refused or didn't answer, or one another device gave first, shows the room's;
// when they can answer, once as a player, or again and again in the audience, whose last vote
// counts; and how each option's tile looks for it. Answers are options' indexes in the server's
// order, wherever the player's own order puts them on screen. Nothing here is logged.
import { shownChoice, type ChoiceTap, type TileLook } from '@partydita/game-kit';
import type { QuizPrivateView } from '@partydita/protocol';

/**
 * The option the player's own view holds as their answer to question `index`, or null: none yet, a
 * view of the question before, which can linger a moment, or one who watches.
 */
export function heldChoice(own: QuizPrivateView, index: number): number | null {
	return own?.role === 'player' && own.index === index ? own.choice : null;
}

/** The answer the screen shows for the question on screen, from the player's last tap. */
export function shownAnswer(
	tap: ChoiceTap<number> | null,
	now: {
		/** The question on screen. */
		readonly index: number;
		/** The player's own view, as read. */
		readonly own: QuizPrivateView;
		/** The player's own view as it came, to tell a newer one. */
		readonly heard: unknown;
		/** The tap's answer was refused or got no answer. */
		readonly failed: boolean;
	},
): number | null {
	return shownChoice(tap, {
		question: now.index,
		heard: now.heard,
		failed: now.failed,
		server: heldChoice(now.own, now.index),
	});
}

/**
 * Whether the player can answer `choice` now: they play this question, the room is live and its
 * options are open; and they haven't picked, since a player's first answer counts, or, in the
 * audience, where the room keeps each member's last vote, `choice` isn't already theirs.
 */
export function canAnswer(
	at: {
		readonly playing: boolean;
		readonly live: boolean;
		readonly reading: boolean;
		readonly picked: number | null;
		/** They're in the audience, voting as its seat. */
		readonly audience?: boolean;
	},
	choice: number,
): boolean {
	if (!at.playing || !at.live || at.reading) return false;
	return at.audience === true ? at.picked !== choice : at.picked === null;
}

/**
 * Each place's look on screen, for the options in `order` (by place, the server's index): the
 * player's pick ringed and the rest dimmed, or open while they can pick where the pick can still
 * change, as a vote in the audience; every one open while they can pick, and dimmed while they
 * can't, as one who watches.
 */
export function looksOf(
	order: readonly number[],
	{
		picked,
		pressable,
		changeable = false,
	}: {
		readonly picked: number | null;
		readonly pressable: boolean;
		/** Another option can still be picked, as a vote in the audience. */
		readonly changeable?: boolean;
	},
): TileLook[] {
	return order.map((option) => {
		if (option === picked) return 'mine';
		return pressable && (picked === null || changeable) ? 'open' : 'dimmed';
	});
}
