// 21's sounds, at the moments the production client plays them, each brought by the room's news
// and the server's clock: a card dealt as each new hand starts, for everyone, one who watches
// included, and as each new card of the player's own comes; the epic one for their 21 on the deal,
// and right for a 21 a hit made, as the screen cheers them (`cheer.ts`), in place of the card's;
// as every hand turns face up on this screen, the flip, then the player's outcome: a round won, the
// reveal for a tie, a loss for a lost hand or one over 21; and the game's end, a win for its
// winners and the reveal for everyone else. Only what changed since the screen before plays: a
// screen that comes in mid-hand or after the turn plays nothing, nor does the same screen coming
// back as the room opens again. Each of the hand's last seconds ticks while it waits on the player,
// and a press plays nothing: the card it brings does. In streamer mode, where the screen cheers
// nothing, neither 21 sounds before the turn, and the ticks go on as the table sees the hand.
import {
	secondsLeft,
	soundsOf,
	ticker,
	type GameSound,
	type ServerClock,
	type SoundEffect,
	type Sounds,
} from '@partydita/game-kit';
import type { TwentyOneOutcome } from '@partydita/protocol';
import { heldOf, type Cheer, type Held } from './cheer';
import { countdownOf } from './header';
import { mineOf, openOf } from './mine';
import { dealtBetween, endedBetween, turnedBetween, type Shown } from './news';
import { seatResultOf, streamedHandOf } from './result';
import type { Screen } from './screen';

/** Every effect 21 plays, fetched as it mounts. */
export const TWENTY_ONE_SOUNDS = [
	'blackjack',
	'correct',
	'deal',
	'flip',
	'gameWin',
	'lose',
	'reveal',
	'roundWin',
	'tick',
] as const satisfies readonly SoundEffect[];

/** The player's outcome as every hand turns, as the production client plays it. */
const OUTCOME_SOUNDS: Readonly<Record<TwentyOneOutcome, SoundEffect>> = {
	win: 'roundWin',
	push: 'reveal',
	lose: 'lose',
	bust: 'lose',
};

/** What a screen brings to the sounds. */
export interface Heard extends Shown {
	readonly you: string;
	readonly watching: boolean;
	/** The player's own hand as the screen shows it, or null with none. */
	readonly held: Held | null;
	/** What the screen cheers of the player's own hand, in whichever hand. */
	readonly cheer: Cheer | null;
}

/**
 * What `screen` brings, its hand `turned` face up on it or not, as it cheers `cheer`. One who
 * watches has no hand of their own on it, as the room may say of one the view still deals in.
 */
export function heardOf(screen: Screen, turned: boolean, cheer: Cheer | null): Heard {
	const { game, you, watching, own } = screen;
	return { game, turned, you, watching, held: watching ? null : heldOf(game, own, you), cheer };
}

/** The cheer's own sound, where `now` cheers what `before` didn't: none where it's the same. */
function cheerSound(before: Cheer | null, now: Cheer | null): SoundEffect | null {
	if (now === null || (before?.hand === now.hand && before.kind === now.kind)) return null;
	return now.kind === 'natural' ? 'blackjack' : 'correct';
}

const count = ({ cards, hidden }: Held): number => cards.length + hidden;

/** Whether the player's own hand got a card more between `before` and `now`, in the same hand. */
const moreCards = (before: Held | null, now: Held | null): boolean =>
	before !== null && now !== null && before.hand === now.hand && count(now) > count(before);

/**
 * The effects that `now` brings, coming after `before`. None after nothing, but the cheer's, which
 * is news within the deal's first seconds alone, a first screen's too, as its words are.
 */
export function soundsBetween(before: Heard | null, now: Heard): SoundEffect[] {
	const cheered = now.watching ? null : cheerSound(before?.cheer ?? null, now.cheer);
	const was = before?.game ?? null;
	const { game } = now;
	if (before === null || was === null || game === null) return cheered === null ? [] : [cheered];
	const effects: SoundEffect[] = [];
	if (cheered !== null) effects.push(cheered);
	else if (dealtBetween(was, game) || moreCards(before.held, now.held)) effects.push('deal');
	if (game.phase === 'result' && turnedBetween(before, now)) {
		effects.push('flip');
		const result = now.watching ? null : seatResultOf(game.view, now.you);
		if (result !== null) effects.push(OUTCOME_SOUNDS[result.outcome]);
	}
	if (endedBetween(was, game)) {
		effects.push(game.view.winners.includes(now.you) ? 'gameWin' : 'reveal');
	}
	return effects;
}

/**
 * Whether the hand on screen still waits on the player: it's played, they play it rather than
 * watch it, and they haven't stood, made 21 or gone over. In streamer mode, as the table sees it,
 * until they stood: their screen shows neither a 21 nor a bust then, nor do its ticks stop for one.
 */
export function waitsOnYou({ game, own, you, watching, streamerMode }: Screen): boolean {
	if (game?.phase !== 'play' || watching) return false;
	return openOf(game, streamerMode ? streamedHandOf(game.view, you) : mineOf(game, own, you));
}

export interface TwentyOneSounds extends Sounds {
	/** Give it what each screen the game draws brings: it plays what changed since the one before. */
	hear(heard: Heard): void;
	/** Give it the screen a few times a second: each of the hand's last seconds ticks once. */
	tick(screen: Screen): void;
}

/** 21's sounds, through the page's `sound`, its countdown on the server's `clock`. */
export function twentyOneSounds(sound: GameSound, clock: ServerClock): TwentyOneSounds {
	const sounds = soundsOf(sound, TWENTY_ONE_SOUNDS);
	const tick = ticker(() => sounds.play('tick'));
	let before: Heard | null = null;
	return {
		play: sounds.play,
		hear(heard) {
			for (const effect of soundsBetween(before, heard)) sounds.play(effect);
			before = heard;
		},
		tick(screen) {
			// On the header's timer: the hand's own clock while it's played.
			const timer = screen.game && countdownOf(screen.game, screen.deadline);
			tick(
				secondsLeft(timer?.deadline ?? null, clock.now()),
				waitsOnYou(screen),
				timer?.urgentUnder,
			);
		},
	};
}
