// Garabato en cadena's phases and its public view, the same for everyone in the room, checked for
// the phase it's in: each phase's screen draws from it. Nothing in it is anyone's secret: it says
// who delivered in a turn, never what, and the albums only as they're revealed.
import { GAME_OVER_PHASE } from './games';
import {
	arrayOf,
	filled,
	nullable,
	number,
	object,
	oneOf,
	ProtocolError,
	recordOf,
	string,
	type Reader,
} from './parse';
import type { GameState } from './roomView';

/**
 * The phases. Turn 0 writes, then the turns alternate between drawing and describing, each one a
 * phase with its own clock; after the last turn, the albums are revealed, then the podium.
 */
export const DOODLE_CHAIN_PHASES = [
	'write',
	'draw',
	'describe',
	'reveal',
	GAME_OVER_PHASE,
] as const;

export type DoodleChainPhase = (typeof DOODLE_CHAIN_PHASES)[number];

/** The phases of a turn, where each seated player works on a chain. */
export const DOODLE_CHAIN_TURN_PHASES = ['write', 'draw', 'describe'] as const;

export type DoodleChainTurnPhase = (typeof DOODLE_CHAIN_TURN_PHASES)[number];

/** Why the game ended: every album was revealed, or too few persons were left. */
export const DOODLE_CHAIN_END_REASONS = ['completed', 'not_enough_players'] as const;

export type DoodleChainEndReason = (typeof DOODLE_CHAIN_END_REASONS)[number];

/**
 * A description that rescued words of the phrase drawn, the step two before it: the indexes of the
 * words to light up in each text, split on single spaces, and the points it gave to whoever
 * described, and to whoever drew where that's a person, never a bot.
 */
export interface DoodleLink {
	/** Into the phrase drawn. */
	readonly from: readonly number[];
	/** Into the description. */
	readonly to: readonly number[];
	readonly points: number;
}

/** What every step of an album says. */
interface StepBase {
	/**
	 * Who made it: a seat's id, a person or one of the room's bots, or null for the game's own bot,
	 * as the last drawing of a game of three, and for the deck's phrase that starts a chain in a
	 * Zapping's round, which nobody wrote.
	 */
	readonly by: string | null;
	/**
	 * The game made it for someone who delivered nothing: a text from the deck, or a blank drawing.
	 * It never scores, and takes no "me encanta".
	 */
	readonly filled: boolean;
}

/** A text step: the phrase written, or a description. */
export interface DoodleTextStep extends StepBase {
	readonly kind: 'text';
	readonly text: string;
	/** Where it's a description that scored, what it rescued; null otherwise. */
	readonly link: DoodleLink | null;
}

/** A drawing step. */
export interface DoodleDrawingStep extends StepBase {
	readonly kind: 'drawing';
	/**
	 * Its blob's id, which `readBlob` asks for, or null for a blank one, which has none, and for one
	 * the host hid.
	 */
	readonly drawing: string | null;
	/**
	 * The host hid it (`doodleHide`): nobody reads it again, nor gives it a "me encanta". The ones it
	 * had stay, and so do its points.
	 */
	readonly hidden: boolean;
}

export type DoodleStep = DoodleTextStep | DoodleDrawingStep;

/** The album on screen in the reveal, and since when, on the server's clock, its step `from` shows. */
export interface DoodleReveal {
	readonly album: number;
	readonly from: number;
	readonly at: number;
}

/**
 * How long, in milliseconds, a text shows in the reveal; a drawing's replay; and how long a drawing
 * stays once replayed. Each step lasts `text`, or `drawing` and `hold`, one after the other.
 */
export interface DoodlePace {
	readonly text: number;
	readonly drawing: number;
	readonly hold: number;
}

/**
 * Garabato en cadena's public view, the same shape in every phase. A part a phase always has is
 * checked there (`DoodleChainPhaseViews`).
 */
export interface DoodleChainView {
	/** The turn being played, from 0; in the reveal and on the podium, the last one played. */
	readonly turn: number;
	/** How many turns the seats play. */
	readonly turns: number;
	/** Every seat, in passing order, fixed at the start: those who left too. */
	readonly seats: readonly string[];
	/** Who still plays: the seats but who left. */
	readonly players: readonly string[];
	/** When the turn started, on the server's clock; null outside a turn. */
	readonly startedAt: number | null;
	/** The turn's clock, on the server's: the phase allows a moment more. Null outside a turn. */
	readonly endsAt: number | null;
	/** In a turn: who delivered, never what. Empty otherwise. */
	readonly delivered: readonly string[];
	/**
	 * In the reveal, the albums up to the one on screen; on the podium, every album as far as it got.
	 * Empty in a turn.
	 */
	readonly albums: readonly (readonly DoodleStep[])[];
	/** In the reveal only. */
	readonly reveal: DoodleReveal | null;
	readonly pace: DoodlePace;
	/**
	 * A round of a private room's Zapping, its short hand: no writing, each chain starting with a
	 * phrase from the deck as its first step, nobody's, two turns, and each album one card, its
	 * phrase showing with its drawing. False where a view doesn't say it, as an older server's.
	 */
	readonly zapping: boolean;
	/** By album shown, by step: how many "me encanta" it has. */
	readonly likes: readonly (readonly number[])[];
	/** On the podium: every seat's total, who left too. Null before. */
	readonly scores: Readonly<Record<string, number>> | null;
	/** On the podium: the top scorers still playing, ties sharing; none when nobody scored. */
	readonly winners: readonly string[];
	/** On the podium. */
	readonly endReason: DoodleChainEndReason | null;
	readonly options: { readonly timeScale: number };
}

/** A turn's view, with its clock. */
export type DoodleTurnView = DoodleChainView & {
	readonly startedAt: number;
	readonly endsAt: number;
};

/** The public view in each phase, with the parts that phase always has. */
export interface DoodleChainPhaseViews {
	readonly write: DoodleTurnView;
	readonly draw: DoodleTurnView;
	readonly describe: DoodleTurnView;
	/** Its album on screen is the last of `albums`, and its step `from` one of that album's. */
	readonly reveal: DoodleChainView & { readonly reveal: DoodleReveal };
	readonly game_over: DoodleChainView & {
		readonly scores: Readonly<Record<string, number>>;
		readonly endReason: DoodleChainEndReason;
	};
}

/** The running Garabato en cadena: its phase, and its public view as that phase has it. */
export type DoodleChainGame = {
	readonly [Phase in DoodleChainPhase]: {
		readonly phase: Phase;
		readonly view: DoodleChainPhaseViews[Phase];
	};
}[DoodleChainPhase];

const ids = arrayOf(string);
const indexes = arrayOf(number);

const link: Reader<DoodleLink> = object((found) => ({
	from: found.required('from', indexes),
	to: found.required('to', indexes),
	points: found.required('points', number),
}));

const step: Reader<DoodleStep> = object((found) => {
	const kind = found.required('kind', oneOf(['text', 'drawing']));
	const by = found.required('by', nullable(string));
	const filled = found.optional('filled', oneOf([true])).filled === true;
	if (kind === 'drawing') {
		return {
			kind,
			by,
			filled,
			drawing: found.required('drawing', nullable(string)),
			hidden: found.optional('hidden', oneOf([true])).hidden === true,
		};
	}
	return {
		kind,
		by,
		filled,
		text: found.required('text', string),
		link: found.optional('link', link).link ?? null,
	};
});

const reveal: Reader<DoodleReveal> = object((found) => ({
	album: found.required('album', number),
	from: found.required('from', number),
	at: found.required('at', number),
}));

const pace: Reader<DoodlePace> = object((found) => ({
	text: found.required('text', number),
	drawing: found.required('drawing', number),
	hold: found.required('hold', number),
}));

const doodleChainView: Reader<DoodleChainView> = object((view) => ({
	turn: view.required('turn', number),
	turns: view.required('turns', number),
	seats: view.required('seats', ids),
	players: view.required('players', ids),
	startedAt: view.required('startedAt', nullable(number)),
	endsAt: view.required('endsAt', nullable(number)),
	delivered: view.required('delivered', ids),
	albums: view.required('albums', arrayOf(arrayOf(step))),
	reveal: view.required('reveal', nullable(reveal)),
	pace: view.required('pace', pace),
	zapping: view.optional('zapping', oneOf([true, false])).zapping === true,
	likes: view.required('likes', arrayOf(indexes)),
	scores: view.required('scores', nullable(recordOf(number))),
	winners: view.required('winners', ids),
	endReason: view.required('endReason', nullable(oneOf(DOODLE_CHAIN_END_REASONS))),
	options: view.required(
		'options',
		object((options) => ({ timeScale: options.required('timeScale', number) })),
	),
}));

const turnView = (view: DoodleChainView, at: string, phase: DoodleChainPhase): DoodleTurnView => ({
	...view,
	startedAt: filled(view.startedAt, `${at}.startedAt`, `the turn’s start, in ${phase}`),
	endsAt: filled(view.endsAt, `${at}.endsAt`, `the turn’s clock, in ${phase}`),
});

type PhaseCheck<Phase extends DoodleChainPhase> = (
	view: DoodleChainView,
	at: string,
) => DoodleChainPhaseViews[Phase];

const PHASES: { readonly [Phase in DoodleChainPhase]: PhaseCheck<Phase> } = {
	write: (view, at) => turnView(view, at, 'write'),
	draw: (view, at) => turnView(view, at, 'draw'),
	describe: (view, at) => turnView(view, at, 'describe'),
	reveal: (view, at) => {
		const shown = filled(view.reveal, `${at}.reveal`, 'the album on screen, in reveal');
		const album = view.albums[shown.album];
		if (album === undefined || shown.album !== view.albums.length - 1) {
			throw new ProtocolError(`${at}.reveal.album`, 'the last album shown, in reveal');
		}
		if (!Number.isInteger(shown.from) || shown.from < 0 || shown.from >= album.length) {
			throw new ProtocolError(`${at}.reveal.from`, 'one of the album’s steps, in reveal');
		}
		return { ...view, reveal: shown };
	},
	game_over: (view, at) => ({
		...view,
		scores: filled(view.scores, `${at}.scores`, 'the totals, in game_over'),
		endReason: filled(view.endReason, `${at}.endReason`, 'why it ended, in game_over'),
	}),
};

/**
 * Reads the running Garabato en cadena's phase and its public view, checked for that phase. Null for
 * a phase this app doesn't know, as a newer server's, with no failure: the next phase it knows brings
 * a view it can draw. Throws a ProtocolError when the view is off-shape for its phase.
 */
export function readDoodleChainGame(
	game: Pick<GameState, 'phase' | 'view'>,
): DoodleChainGame | null {
	if (!(DOODLE_CHAIN_PHASES as readonly string[]).includes(game.phase)) return null;
	const phase = game.phase as DoodleChainPhase;
	const at = 'game.view';
	const check = PHASES[phase] as PhaseCheck<DoodleChainPhase>;
	return { phase, view: check(doodleChainView(game.view, at), at) } as DoodleChainGame;
}
