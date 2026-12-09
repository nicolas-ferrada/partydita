// Fake snapshots of every phase, as the server sends their views, for the game's tests: never
// imported by the game itself. Ana hosts, Beto is on this screen, and Caro and Dani are seated
// too. The night played seven games, and its ceremony has eight awards; the fourth is on screen in
// `award`.
import {
	FORGETFUL,
	type GameContext,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
	type KitTranslate,
	type OtherGames,
} from '@partydita/game-kit';
import type { AwardsPhase } from '@partydita/protocol';
import type { en } from './texts/en';

export const ANA = 'p-ana';
export const BETO = 'p-beto';
export const CARO = 'p-caro';
export const DANI = 'p-dani';

const names = { [ANA]: 'Ana', [BETO]: 'Beto', [CARO]: 'Caro', [DANI]: 'Dani' };

const base = {
	since: 1_000,
	played: 7,
	total: 8,
	names,
	awards: null,
	table: null,
	highlight: null,
};

const telepath = { id: 'telepath', game: 'rate', winners: [CARO], value: 4 };

/** Each phase's public view, as the server sends it. */
export const VIEWS = {
	intro: { ...base, index: -1, award: null, shownAt: 10_000, revealAt: 12_500 },
	award: { ...base, index: 3, award: telepath, shownAt: 20_000, revealAt: 22_500 },
	table: {
		...base,
		index: 8,
		award: null,
		shownAt: 30_000,
		revealAt: 32_500,
		awards: [telepath, { id: 'mvp', game: null, winners: [ANA], value: 52 }],
		table: [
			{ id: ANA, played: 7, points: 52, wins: 4, awards: ['mvp'] },
			{ id: CARO, played: 7, points: 30, wins: 1, awards: ['telepath'] },
		],
	},
} as const satisfies { readonly [Phase in AwardsPhase]: object };

const seat = (id: string, name: string): GameSeat => ({
	id,
	name,
	avatar: null,
	character: { body: 'pink', accessory: 'none', accent: 'pink' },
	bot: false,
	away: false,
});

export const SEATS: readonly GameSeat[] = [
	seat(ANA, 'Ana'),
	seat(BETO, 'Beto'),
	seat(CARO, 'Caro'),
	seat(DANI, 'Dani'),
];

/**
 * The room as the game gets it: Beto's screen in `phase`, unless told otherwise. One who `watching`
 * isn't seated in the ceremony, as one who became host while watching.
 */
export function snapshotOf(
	phase: string,
	{
		view = VIEWS[phase as AwardsPhase] ?? {},
		you = BETO,
		host = ANA,
		live = true,
		watching = false,
	}: {
		view?: unknown;
		you?: string;
		host?: string | null;
		live?: boolean;
		watching?: boolean;
	} = {},
): GameSnapshot {
	return {
		phase,
		deadline: 40_000,
		step: 7,
		view,
		private: null,
		seats: watching ? SEATS.filter(({ id }) => id !== you) : SEATS,
		you,
		host,
		watching,
		live,
		started: false,
	};
}

/** The game's texts in one language, as the app fills them in. */
export function translatorOf(
	texts: Readonly<Record<keyof typeof en, string>>,
): GameTranslate<typeof en> {
	return ((key: keyof typeof en, params?: Readonly<Record<string, string | number>>) =>
		texts[key].replace(/\{(\w+)\}/g, (whole, name: string) =>
			String(params?.[name] ?? whole),
		)) as GameTranslate<typeof en>;
}

/**
 * game-kit's texts as the tests read them: the key, then its values. The words are the app's, which
 * a game never imports.
 */
export const kit = ((key: string, params?: Readonly<Record<string, string | number>>) =>
	[key, ...Object.values(params ?? {})].join(' ')) as KitTranslate;

/**
 * The other games, as the app names them: Rate and Trivia, in each language, the Spanish name
 * marked as the tests mark a fake one.
 */
export function gamesIn(language: 'en' | 'es'): OtherGames {
	const names: Readonly<Record<string, string>> = { rate: 'Rate', quiz: 'Trivia' };
	return {
		name: (id) => {
			const name = names[id];
			return name === undefined ? null : language === 'en' ? name : `[es] ${name}`;
		},
		rounds: [],
	};
}

/**
 * A context with the room fixed at `room`, whose actions are never answered, the server's clock
 * stopped at `now`, and the other games by name as `games` names them, or none.
 */
export function contextOf(
	room: GameSnapshot,
	t: GameTranslate<typeof en>,
	now: number | null = 0,
	games?: OtherGames,
): GameContext<typeof en> {
	const fixed = <Value>(value: Value) => ({
		subscribe(run: (value: Value) => void) {
			run(value);
			return () => {};
		},
		state: value,
	});
	return {
		room: fixed(room),
		act: () => new Promise(() => {}),
		clock: { now: () => now },
		t,
		kit,
		strip: {
			...fixed({ shown: false, atTable: [] }),
			point() {},
			turn() {},
			react() {},
			moment: () => Promise.resolve(),
		},
		claimBack: () => () => {},
		claimHeight: () => () => {},
		sound: { load() {}, play() {} },
		memory: FORGETFUL,
		...(games === undefined ? {} : { games }),
	};
}
