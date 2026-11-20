import { describe, expect, it } from 'vitest';
import type { Overlay } from '../avatars/avatars';
import { restPose, type Pose } from '../avatars/pose';
import type { StuntMove, StuntName } from './list';
import type { Point } from '../nav/grid';
import {
	BLOWN,
	CRICKETS,
	LAUNCH,
	landing,
	launchTimes,
	rimFor,
	shownLength,
	stuntLength,
	WATERMELON_AT,
	type StuntSound,
} from './motion';
import { createStuntPlayer, EASE_BACK } from './play';

/** A character's own pose: seated at (2, 0.16, 3), facing the camera. */
const own = (): Pose => ({ ...restPose(), x: 2, y: 0.16, z: 3, arms: [0.15, 0.15] });

/** A way back, straight across to where it goes, then along to it. */
const straight = (from: Point, to: Point): readonly Point[] => [
	{ x: from.x, z: from.z },
	{ x: from.x, z: to.z },
	{ x: to.x, z: to.z },
];

function setUp(still = false, route?: (from: Point, to: Point) => readonly Point[]) {
	const overlays = new Map<number, Overlay>();
	const given: [number, Overlay | null][] = [];
	const heard: StuntSound[][] = [];
	let step: StuntSound[] = [];
	const told: (readonly StuntName[])[] = [];
	const player = createStuntPlayer({
		overlay: (avatar, over) => {
			given.push([avatar, over]);
			if (over) overlays.set(avatar, over);
			else overlays.delete(avatar);
		},
		ground: () => 0,
		still,
		sound: (sound) => void step.push(sound),
		onChange: (names) => void told.push(names),
		...(route ? { route } : {}),
	});
	/** The pose `avatar` is drawn in now: its own, with whatever overlay it has drawn over it. */
	const drawn = (avatar: number): Pose => {
		const pose = own();
		overlays.get(avatar)?.pose(pose);
		return pose;
	};
	/** Runs the player for `seconds` at 60 fps, drawing each character as the plaza would. */
	const run = (seconds: number): void => {
		for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
			for (const avatar of overlays.keys()) drawn(avatar);
			player.step(1 / 60);
			heard.push(step);
			step = [];
		}
	};
	return { player, overlays, given, heard, told, drawn, run };
}

const blown: StuntMove = { stunt: 'blownBack' };

describe('createStuntPlayer', () => {
	it('draws a stunt over each of its characters, with its face, and gives each back as it ends', () => {
		const { player, overlays, drawn, run, given } = setUp();
		player.play([4, 7], blown, Number.POSITIVE_INFINITY);
		expect([...overlays.keys()]).toEqual([4, 7]);
		expect(overlays.get(4)?.mood).toBe('wow');
		expect(drawn(4)).toEqual(own());
		run(BLOWN.fall + BLOWN.lie / 2);
		expect(drawn(4).tip).toBeLessThan(-1.8);
		expect(drawn(7).tip).toBeLessThan(-1.8);
		run(stuntLength(blown));
		expect(overlays.size).toBe(0);
		expect(given.slice(-2)).toEqual([
			[7, null],
			[4, null],
		]);
	});

	it('plays a launch to the side the close-up looks at each from, where it says one', () => {
		const { player, drawn, run } = setUp();
		const move: StuntMove = { stunt: 'launched', to: 'rim' };
		player.play([2, 5], move, Number.POSITIVE_INFINITY, {
			shownTo: (avatar) => (avatar === 2 ? 1.2 : null),
		});
		expect(player.playing.map(({ avatar, shownTo }) => [avatar, shownTo])).toEqual([
			[2, 1.2],
			[5, null],
		]);
		// On the rim, the one with a side faces it, where it lands on it; the other, the way it came.
		run(launchTimes('rim').land + LAUNCH.tada / 2);
		const shown = drawn(2);
		expect(shown.facing).toBeCloseTo(1.2, 5);
		expect([shown.x, shown.z]).toEqual([
			landing('rim', own(), 1.2).x,
			landing('rim', own(), 1.2).z,
		]);
		expect(drawn(5).x).toBeCloseTo(landing('rim', own()).x, 9);
		// Without a side for any, none.
		player.play([3], move, Number.POSITIVE_INFINITY);
		expect(player.playing.at(-1)?.shownTo).toBeNull();
	});

	it('quickens a stunt to fit the time it’s given', () => {
		const { player, overlays, run } = setUp();
		player.play([1], blown, 2);
		run(1.95);
		expect(overlays.has(1)).toBe(true);
		run(0.1);
		expect(overlays.has(1)).toBe(false);
	});

	it('quickens what a launch shows to fit the time it’s given, its run back setting off within it', () => {
		const { player, run } = setUp(false, straight);
		const move: StuntMove = { stunt: 'launched', to: 'fountain' };
		player.play([1], move, 2);
		run(1 / 60);
		const r = player.playing[0];
		expect(r?.back).not.toBeNull();
		// It sets off back before the time it's given is up, quickened to.
		const pace = shownLength(move) / 2;
		expect(launchTimes('fountain').back / pace).toBeLessThan(2);
	});

	it('runs a launch back along the way it finds, by the time it’s given, on foot', () => {
		const { player, overlays, drawn, run } = setUp(false, straight);
		const move: StuntMove = { stunt: 'launched', to: 'fountain' };
		player.play([1], move, Number.POSITIVE_INFINITY, { until: 5 });
		run(1 / 60);
		const back = player.playing[0]?.back;
		expect(back?.route[0]).toEqual({ x: rimFor(own()).x, z: rimFor(own()).z });
		expect(back?.route.at(-1)).toEqual({ x: own().x, z: own().z });
		// Running along it, its feet going.
		run(launchTimes('fountain').back + 0.4);
		const running = drawn(1);
		expect(running.y).toBeLessThan(0.5);
		expect(Math.abs(running.feet[0] - own().feet[0])).toBeGreaterThan(0.01);
		// Back by the time it's given.
		run(5 - launchTimes('fountain').back - 0.4 - 1 / 60);
		expect(overlays.has(1)).toBe(false);
		expect(drawn(1)).toEqual(own());
	});

	it('finds the ways back of a table launched at once a few a frame, and none with less motion', () => {
		const { player, run } = setUp(false, straight);
		const move: StuntMove = { stunt: 'launched', to: 'rim' };
		player.play([1, 2, 3, 4, 5], move, Number.POSITIVE_INFINITY);
		const found = () => player.playing.filter(({ back }) => back !== null).length;
		run(1 / 60);
		expect(found()).toBe(2);
		run(2 / 60);
		expect(found()).toBe(5);
		const still = setUp(true, straight);
		still.player.play([1], move, Number.POSITIVE_INFINITY);
		still.run(1);
		expect(still.player.playing[0]?.back).toBeNull();
	});

	it('makes each sound once as its stunts reach it, however many play it', () => {
		const { player, run, heard } = setUp();
		player.play([1, 2, 3], blown, Number.POSITIVE_INFINITY);
		run(stuntLength(blown));
		expect(heard.flat()).toEqual(['whoosh', 'thud']);
		// The thud as they land.
		const thud = heard.findIndex((sounds) => sounds.includes('thud'));
		expect(thud / 60).toBeCloseTo(BLOWN.fall, 1);
	});

	it('plays a new one of a kind from its start, and one of another kind over it', () => {
		const { player, run, overlays, drawn } = setUp();
		player.play([1], blown, Number.POSITIVE_INFINITY);
		run(1);
		player.play([1], blown, Number.POSITIVE_INFINITY);
		expect(player.playing).toHaveLength(1);
		expect(player.playing[0]?.t).toBe(0);
		player.play([1], { stunt: 'scorched' }, Number.POSITIVE_INFINITY);
		expect(player.playing.map(({ move }) => move.stunt)).toEqual(['blownBack', 'scorched']);
		// Sooty from the scorch, and blown back by the other, its face the latest's.
		expect(overlays.get(1)?.sooty).toBe(true);
		run(BLOWN.fall + 0.1);
		expect(drawn(1).tip).toBeLessThan(-1.8);
		expect(drawn(1).hat).toBeGreaterThan(0);
	});

	it('eases a stunt ended early back to its character’s own pose, and is done with it', () => {
		const { player, run, overlays, drawn } = setUp();
		const end = player.play([1], blown, Number.POSITIVE_INFINITY);
		run(1);
		const tipped = drawn(1).tip;
		end();
		run(EASE_BACK / 2);
		expect(drawn(1).tip).toBeGreaterThan(tipped);
		expect(drawn(1).tip).toBeLessThan(0);
		run(EASE_BACK / 2 + 0.02);
		expect(overlays.has(1)).toBe(false);
		// Ending it again, or once it's over, does nothing.
		end();
		expect(player.playing).toHaveLength(0);
	});

	it('ends every stunt at once, each character as itself again', () => {
		const { player, run, overlays, told } = setUp();
		player.play([1, 2], blown, Number.POSITIVE_INFINITY);
		player.play([3], { stunt: 'dizzy' }, Number.POSITIVE_INFINITY);
		run(0.5);
		player.endAll();
		expect(overlays.size).toBe(0);
		expect(player.playing).toHaveLength(0);
		expect(told).toEqual([['blownBack'], ['blownBack', 'dizzy'], []]);
	});

	it('holds a still pose for a stunt’s time with less motion, with its sounds, and ends at once', () => {
		const { player, run, overlays, drawn, heard } = setUp(true);
		player.play([1], blown, Number.POSITIVE_INFINITY);
		run(0.1);
		const first = drawn(1);
		run(1);
		expect(drawn(1)).toEqual(first);
		expect(first.tip).toBeLessThan(0);
		expect(first.x).toBe(own().x);
		run(stuntLength(blown));
		expect(overlays.has(1)).toBe(false);
		expect(heard.flat()).toEqual(['whoosh', 'thud']);
		const end = player.play([1], blown, Number.POSITIVE_INFINITY);
		end();
		expect(overlays.has(1)).toBe(false);
	});

	it('turns those who look on at one alone with the crickets to stare at them, silent, their own face kept', () => {
		// Where each sits, in a row facing +z: the one alone, two who look on, and one who doesn't.
		const ALONG = new Map([
			[1, 0],
			[2, 1],
			[3, -1.5],
			[4, 3],
		]);
		const seated = (avatar: number): Pose => ({
			...restPose(),
			x: ALONG.get(avatar) ?? 0,
			y: 0.16,
			z: 3,
		});
		for (const still of [false, true]) {
			const overlays = new Map<number, Overlay>();
			const heard: StuntSound[] = [];
			const player = createStuntPlayer({
				overlay: (avatar, over) => {
					if (over) overlays.set(avatar, over);
					else overlays.delete(avatar);
				},
				ground: () => 0,
				still,
				sound: (sound) => void heard.push(sound),
			});
			const drawn = (avatar: number): Pose => {
				const pose = seated(avatar);
				overlays.get(avatar)?.pose(pose);
				return pose;
			};
			const run = (seconds: number): void => {
				for (let t = 0; t < seconds - 1e-9; t += 1 / 60) {
					for (const avatar of [...overlays.keys()]) drawn(avatar);
					player.step(1 / 60);
				}
			};
			const end = player.play([1], { stunt: 'crickets' }, Number.POSITIVE_INFINITY, {
				onlookers: (avatar) => (avatar === 1 ? [1, 2, 3] : []),
			});
			expect(player.playing.map(({ avatar, watching }) => [avatar, watching])).toEqual([
				[1, null],
				[2, 1],
				[3, 1],
			]);
			// The one alone's face, and the others their own.
			expect(overlays.get(1)?.mood).toBe('wow');
			expect(overlays.get(2)?.mood).toBeNull();
			expect(overlays.has(4)).toBe(false);
			run(1);
			// Turned toward them: one on their right to its left, one on their left to its right.
			expect(drawn(2).facing, String(still)).toBeLessThan(-0.4);
			expect(drawn(3).facing, String(still)).toBeGreaterThan(0.4);
			expect(drawn(4).facing).toBe(0);
			run(CRICKETS.length);
			// Only the one alone's sounds, each once, and every one as itself again.
			expect(heard).toEqual(['chirp', 'rustle', 'chirp', 'chirp']);
			expect(overlays.size).toBe(0);
			// Ended early, those looking on ease back too.
			const stop = player.play([1], { stunt: 'crickets' }, Number.POSITIVE_INFINITY, {
				onlookers: () => [2],
			});
			run(1);
			stop();
			run(EASE_BACK + 0.05);
			expect(overlays.size).toBe(0);
			end();
		}
	});

	it('covers what a character wears on its head while a watermelon’s half sits on it, and gives it back', () => {
		const { player, overlays, run } = setUp();
		const melon: StuntMove = { stunt: 'watermelon' };
		player.play([1], melon, Number.POSITIVE_INFINITY);
		expect(overlays.get(1)?.bare).toBe(false);
		run(WATERMELON_AT.split + 0.05);
		expect(overlays.get(1)?.bare).toBe(true);
		run(WATERMELON_AT.off - WATERMELON_AT.split);
		expect(overlays.get(1)?.bare).toBe(false);
		// Ended early, it gives it back as it eases back.
		const end = player.play([1], melon, Number.POSITIVE_INFINITY);
		run(WATERMELON_AT.split + 0.05);
		expect(overlays.get(1)?.bare).toBe(true);
		end();
		expect(overlays.get(1)?.bare).toBe(false);
		// With less motion, covered all along.
		const still = setUp(true);
		still.player.play([1], melon, Number.POSITIVE_INFINITY);
		expect(still.overlays.get(1)?.bare).toBe(true);
	});

	it('draws nothing more for a character it plays no stunt on', () => {
		const { player, drawn } = setUp();
		player.play([], blown, Number.POSITIVE_INFINITY);
		expect(player.playing).toHaveLength(0);
		expect(drawn(1)).toEqual(own());
	});
});
