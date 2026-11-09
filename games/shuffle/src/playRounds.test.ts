import type { GameSnapshot, MountedGame, Readable, RoundPlayer } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { DEADLINE, snapshotOf, VIEWS } from './fixtures';
import { playRounds } from './playRounds';

/** The room as the app hands it: a snapshot now, and each next one told to whoever follows it. */
function roomAt(first: GameSnapshot): Readable<GameSnapshot> & { set(next: GameSnapshot): void } {
	let now = first;
	const runs = new Set<(snapshot: GameSnapshot) => void>();
	return {
		subscribe(run) {
			const entry = (snapshot: GameSnapshot): void => run(snapshot);
			runs.add(entry);
			entry(now);
			return () => void runs.delete(entry);
		},
		get state() {
			return now;
		},
		set(next) {
			now = next;
			for (const run of [...runs]) run(now);
		},
	};
}

/** The match in a round of `game`, in that game's `phase`, its view saying which. */
const inRound = (game: string, phase: string, stage = 2, spinAt = -1_000): GameSnapshot =>
	snapshotOf('round', {
		roomPhase: `${game}:${phase}`,
		view: {
			...VIEWS.round,
			stage,
			spinAt,
			current: { game, phase, deadline: DEADLINE, view: { game, phase } },
		},
	});

/** A round played by the fake player: its game, its place, what its room said, and whether it went. */
interface Played {
	readonly id: string;
	readonly place: HTMLElement;
	readonly seen: GameSnapshot[];
	gone: boolean;
}

/** A round player that keeps what it was asked to play, each round following its room. */
function fakePlayer(): { player: Pick<RoundPlayer, 'play'>; played: Played[] } {
	const played: Played[] = [];
	return {
		played,
		player: {
			play(id, place, room): MountedGame {
				const round: Played = { id, place, seen: [], gone: false };
				played.push(round);
				const stop = room.subscribe((snapshot) => {
					if (!round.gone) round.seen.push(snapshot);
				});
				return {
					unmount() {
						round.gone = true;
						stop();
						return Promise.resolve();
					},
				};
			},
		},
	};
}

const PLACE = { id: 'place' } as unknown as HTMLElement;

describe('playing the rounds in the round’s place', () => {
	it('plays the round in progress at once, in the place, from the round’s room', () => {
		const { player, played } = fakePlayer();
		playRounds(player, roomAt(inRound('quiz', 'question')), PLACE);
		expect(played).toHaveLength(1);
		expect(played[0]?.id).toBe('quiz');
		expect(played[0]?.place).toBe(PLACE);
		expect(played[0]?.seen.at(-1)).toMatchObject({
			phase: 'question',
			view: { game: 'quiz', phase: 'question' },
			asRound: true,
			started: false,
		});
	});

	it('keeps one mount while its game moves from phase to phase, its room following', () => {
		const { player, played } = fakePlayer();
		const room = roomAt(inRound('quiz', 'question'));
		playRounds(player, room, PLACE);
		room.set(inRound('quiz', 'reveal'));
		room.set({ ...inRound('quiz', 'reveal'), live: false });
		expect(played).toHaveLength(1);
		expect(played[0]?.gone).toBe(false);
		expect(played[0]?.seen.map(({ phase, live }) => `${phase} ${live}`)).toEqual([
			'question true',
			'reveal true',
			'reveal false',
		]);
	});

	it('plays a new round anew, and the one before is gone', () => {
		const { player, played } = fakePlayer();
		const room = roomAt(inRound('quiz', 'question', 2, 100));
		playRounds(player, room, PLACE);
		room.set(inRound('rate', 'writing', 3, 9_100));
		expect(played.map(({ id, gone }) => `${id} ${gone ? 'gone' : 'playing'}`)).toEqual([
			'quiz gone',
			'rate playing',
		]);
	});

	it('plays a round that replaced a skipped one anew, its game the same or another', () => {
		const { player, played } = fakePlayer();
		const room = roomAt(inRound('quiz', 'question', 2, 100));
		playRounds(player, room, PLACE);
		// Skipped, the wheel spun again for the same round.
		room.set(inRound('rate', 'writing', 2, 6_100));
		// A pool of two may land on the same game again after another skip.
		room.set(inRound('rate', 'writing', 2, 12_100));
		expect(played.map(({ id, gone }) => `${id} ${gone ? 'gone' : 'playing'}`)).toEqual([
			'quiz gone',
			'rate gone',
			'rate playing',
		]);
	});

	it('lets the round go as the room leaves it, its room never told of the match’s next phase', () => {
		for (const next of ['spin', 'standings', 'game_over'] as const) {
			const { player, played } = fakePlayer();
			const room = roomAt(inRound('quiz', 'reveal'));
			playRounds(player, room, PLACE);
			room.set(snapshotOf(next));
			expect(played[0]?.gone, next).toBe(true);
			expect(played[0]?.seen.map(({ phase }) => phase)).toEqual(['reveal']);
			expect(played, next).toHaveLength(1);
		}
	});

	it('gives a round one room for each of the match’s, however often it’s read', () => {
		const room = roomAt(inRound('quiz', 'question'));
		const seen: GameSnapshot[] = [];
		let held: Readable<GameSnapshot> | undefined;
		playRounds(
			{
				play(_id, _place, round) {
					held = round;
					round.subscribe((snapshot) => seen.push(snapshot));
					return { unmount: () => Promise.resolve() };
				},
			},
			room,
			PLACE,
		);
		expect(held?.state).toBe(seen.at(-1));
		expect(held?.state).toBe(held?.state);
		room.set(inRound('quiz', 'reveal'));
		expect(seen).toHaveLength(2);
		expect(held?.state).toBe(seen.at(-1));
	});

	it('tells a round still going out nothing more as the room leaves it, though its room was read', () => {
		for (const next of ['spin', 'standings', 'game_over'] as const) {
			const room = roomAt(inRound('hidden_word', 'word_result'));
			let told = 0;
			let held: Readable<GameSnapshot> | undefined;
			playRounds(
				{
					// Its game plays its exit, still following its room, as it's unmounted.
					play(_id, _place, round) {
						held = round;
						round.subscribe(() => (told += 1));
						return { unmount: () => Promise.resolve() };
					},
				},
				room,
				PLACE,
			);
			// As the app reads it, for the round's end-of-round moment.
			void held?.state;
			room.set(snapshotOf(next));
			expect(told, next).toBe(1);
		}
	});

	it('holds the round as it last was for one who reads it after the room left it', () => {
		const { player } = fakePlayer();
		const room = roomAt(inRound('quiz', 'reveal'));
		let held: Readable<GameSnapshot> | undefined;
		playRounds(
			{
				play(id, place, round) {
					held = round;
					return player.play(id, place, round);
				},
			},
			room,
			PLACE,
		);
		room.set(snapshotOf('standings'));
		expect(held?.state.phase).toBe('reveal');
		const seen: string[] = [];
		held?.subscribe(({ phase }) => seen.push(phase))();
		expect(seen).toEqual(['reveal']);
	});

	it('plays a round of a game this version doesn’t have by its id, for the app to say so', () => {
		const { player, played } = fakePlayer();
		playRounds(player, roomAt(inRound('a_newer_game', 'auction')), PLACE);
		expect(played.map(({ id }) => id)).toEqual(['a_newer_game']);
	});

	it('lets the round in progress go as the place does, and plays nothing after', () => {
		const { player, played } = fakePlayer();
		const room = roomAt(inRound('quiz', 'question', 2, 100));
		const stop = playRounds(player, room, PLACE);
		stop();
		expect(played[0]?.gone).toBe(true);
		room.set(inRound('rate', 'writing', 3, 9_100));
		expect(played).toHaveLength(1);
	});

	it('plays nothing between rounds', () => {
		const { player, played } = fakePlayer();
		const room = roomAt(snapshotOf('spin'));
		playRounds(player, room, PLACE);
		room.set(snapshotOf('standings'));
		expect(played).toHaveLength(0);
		room.set(inRound('quiz', 'question'));
		expect(played.map(({ id }) => id)).toEqual(['quiz']);
	});
});
