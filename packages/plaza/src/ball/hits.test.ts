import { describe, expect, it } from 'vitest';
import type { Overlay } from '../avatars/avatars';
import { restPose, type Pose } from '../avatars/pose';
import { REACTION_SECONDS } from '../cues';
import type { StuntMove } from '../stunts/list';
import { DIZZY, type StuntSound } from '../stunts/motion';
import { createStuntPlayer } from '../stunts/play';
import { createHits, HARD, LATEST, type Body, type HitsOptions } from './hits';
import { TOUCH } from './kicks';
import { BALL, rollFrom, STEP, type BallKick, type Roll, type Solid } from './roll';

/** Open ground, far bigger than any roll, with nothing on it. */
const OPEN: Solid = { bounds: { x0: -100, x1: 100, z0: -100, z1: 100 }, obstacles: [] };

/** A kick from the middle toward +x, a bit harder than walking into it. */
const KICK: BallKick = { at: { x: 0, z: 0 }, heading: 0, power: 0.6 };

/** A character standing at (x, z), where a test may move it. */
const standing = (id: number, x: number, z: number): Body & { x: number; z: number } => ({
	id,
	x,
	z,
	sit: { value: 0, goal: 0 },
});

/** Stunts that count each dizzy asked for and play none, so that nobody is ever in one. */
function counting() {
	const played: { ids: readonly number[]; move: StuntMove; within: number }[] = [];
	const stunts = {
		playing: [],
		play: (ids: readonly number[], move: StuntMove, within: number) => {
			played.push({ ids, move, within });
			return () => {};
		},
	};
	return { stunts, played, hit: () => played.flatMap(({ ids }) => ids) };
}

/** The plaza's stunts as they play, without drawing: with less motion when `still`. */
function realStunts(still = false) {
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
	/** The pose `avatar` is drawn in now, standing at the middle, with its stunt over it. */
	const drawn = (avatar: number): Pose => {
		const pose = restPose();
		overlays.get(avatar)?.pose(pose);
		return pose;
	};
	return { player, heard, overlays, drawn };
}

interface Run {
	readonly roll: Roll;
	readonly hits: ReturnType<typeof createHits>;
	/** Draws frames at `fps` for `seconds`, moving each body as `move` says first. */
	frames(seconds: number, fps?: number, move?: (t: number) => void): void;
}

/** Kicks the ball with `kick` within `solid`, and follows it with hits over `bodies`. */
function kicked(
	options: HitsOptions,
	bodies: readonly Body[],
	kick: BallKick = KICK,
	solid: Solid = OPEN,
	step?: (dt: number) => void,
): Run {
	const roll = rollFrom(kick, solid);
	const hits = createHits(options);
	let t = 0;
	hits.follow(roll, t);
	return {
		roll,
		hits,
		frames(seconds, fps = 60, move) {
			const end = t + seconds;
			while (t < end - 1e-9) {
				t += 1 / fps;
				move?.(t);
				hits.to(t, bodies);
				step?.(1 / fps);
			}
		},
	};
}

const always = () => true;

describe('createHits', () => {
	it('makes a character standing in the ball’s way dizzy, once, however long it rolls through them', () => {
		const { stunts, played } = counting();
		const run = kicked({ stunts: () => stunts, drawn: always }, [standing(7, 2, 0.2)]);
		run.frames(4);
		expect(played).toEqual([{ ids: [7], move: { stunt: 'dizzy' }, within: REACTION_SECONDS }]);
		// Rolled through and well past them.
		expect(run.roll.rest.x).toBeGreaterThan(2 + TOUCH);
	});

	it('plays the dizzy stunt on them, with its boing, holding one pose with less motion', () => {
		for (const still of [false, true]) {
			const { player, heard, overlays, drawn } = realStunts(still);
			const run = kicked(
				{ stunts: () => player, drawn: always },
				[standing(7, 2, 0)],
				KICK,
				OPEN,
				(dt) => player.step(dt),
			);
			run.frames(0.6);
			expect(player.playing.map(({ avatar, move }) => [avatar, move.stunt])).toEqual([
				[7, 'dizzy'],
			]);
			expect(heard).toEqual(['boing']);
			expect(overlays.get(7)?.mood).toBe('sus');
			const a = drawn(7);
			run.frames(0.4);
			const b = drawn(7);
			// With less motion it holds one pose; otherwise it wobbles.
			if (still) expect(b).toEqual(a);
			else expect(b).not.toEqual(a);
			// Never moved off its spot.
			expect([b.x, b.z]).toEqual([0, 0]);
			run.frames(DIZZY.length);
			expect(overlays.has(7)).toBe(false);
		}
	});

	it('hits someone walking into its way, as each screen draws them where they are then', () => {
		const roll = rollFrom(KICK, OPEN);
		// When the ball is at x = 3, where they cross its way, walking along z.
		const at = { x: 0, z: 0 };
		let crossing = 0;
		for (; crossing < roll.rolls; crossing += STEP) {
			roll.at(crossing, at);
			if (at.x >= 3) break;
		}
		const pace = 1.2;
		const walker = (late: number) => {
			const body = standing(5, 3, 0);
			const { stunts, hit } = counting();
			const run = kicked({ stunts: () => stunts, drawn: always }, [body]);
			// Drawn `late` seconds behind where they are.
			run.frames(4, 60, (t) => (body.z = (t - late - crossing) * pace));
			return hit();
		};
		// Where they are on their own screen, the ball rolls into them.
		expect(walker(0)).toEqual([5]);
		// Drawn trailing behind on another, they're still a step short of its way as it rolls past:
		// the same ball, no hit.
		expect(walker(0.7)).toEqual([]);
	});

	it('never hits a seated character, nor one sitting down or still halfway up', () => {
		for (const sit of [
			{ value: 1, goal: 1 },
			{ value: 0.2, goal: 1 },
			{ value: 0.7, goal: 0 },
		]) {
			const { stunts, played } = counting();
			kicked({ stunts: () => stunts, drawn: always }, [{ id: 1, x: 2, z: 0, sit }]).frames(4);
			expect(played).toEqual([]);
		}
	});

	it('hits nobody it rests against, nor anyone who walks into it at rest', () => {
		const { stunts, played } = counting();
		const roll = rollFrom(KICK, OPEN);
		// Where it comes to rest, just touching them, slower and slower.
		const leaning = standing(1, roll.rest.x + TOUCH - 0.05, 0);
		const walker = standing(2, roll.rest.x + 1, 0);
		const run = kicked({ stunts: () => stunts, drawn: always }, [leaning, walker]);
		run.frames(roll.rolls + 0.5, 60, (t) => {
			if (t > roll.rolls) walker.x = Math.max(roll.rest.x, walker.x - 0.05);
		});
		expect(walker.x).toBe(roll.rest.x);
		expect(played).toEqual([]);
	});

	it('hits nobody it rolls away from: whoever kicked it, or walks into it from behind', () => {
		const { stunts, played } = counting();
		const kicker = standing(1, -0.4, 0);
		const chaser = standing(2, -0.3, 0);
		const at = { x: 0, z: 0 };
		const run = kicked({ stunts: () => stunts, drawn: always }, [kicker, chaser]);
		// The chaser on its heels all the way.
		run.frames(4, 60, (t) => {
			run.roll.at(t, at);
			chaser.x = at.x - TOUCH / 2;
		});
		expect(played).toEqual([]);
	});

	it('hits one again only once no stunt plays on them: not as it bounces back while they’re dizzy', () => {
		const body = standing(3, 2, 0);
		// A wall just past them: the ball rolls through them, out the other side, and back.
		const walled: Solid = {
			bounds: { x0: -100, x1: body.x + TOUCH + BALL.radius + 0.1, z0: -100, z1: 100 },
			obstacles: [],
		};
		// With nothing playing on them, both ways through are a hit each.
		const { stunts, hit } = counting();
		kicked({ stunts: () => stunts, drawn: always }, [body], KICK, walled).frames(4);
		expect(hit()).toEqual([3, 3]);
		// Dizzy from the first, the second isn't: one boing, and the dizziness from the first goes on.
		const { player, heard } = realStunts();
		const run = kicked({ stunts: () => player, drawn: always }, [body], KICK, walled, (dt) =>
			player.step(dt),
		);
		run.frames(1.5);
		expect(heard).toEqual(['boing']);
		expect(player.playing).toHaveLength(1);
		const first = player.playing[0];
		expect(first?.t).toBeGreaterThan(1.1);
		run.frames(DIZZY.length);
		expect(player.playing).toHaveLength(0);
		// Kicked at them again once it's over, they are.
		run.hits.follow(rollFrom(KICK, walled), 0);
		for (let t = 0; t < 1; t += 1 / 60) {
			run.hits.to(t, [body]);
			player.step(1 / 60);
		}
		expect(player.playing.map(({ avatar }) => avatar)).toEqual([3]);
		expect(player.playing[0]).not.toBe(first);
	});

	it('hits nobody in a stunt already, nor anyone who isn’t drawn, nor before the stunts have come', () => {
		const { player } = realStunts();
		player.play([1], { stunt: 'floated' }, Number.POSITIVE_INFINITY);
		const bodies = [standing(1, 2, 0), standing(2, 2, 0.3)];
		kicked({ stunts: () => player, drawn: (id) => id !== 2 }, bodies).frames(4);
		expect(player.playing.map(({ move }) => move.stunt)).toEqual(['floated']);
		const before = kicked({ stunts: () => undefined, drawn: always }, [standing(1, 2, 0)]);
		before.frames(4);
		expect(before.roll.rest.x).toBeGreaterThan(2 + TOUCH);
	});

	it('hits whoever it hits alike at 30, 60 and 144 frames a second: it tests its own steps', () => {
		// A crowd strewn about its way, some square in it and some only grazed.
		const crowd: Body[] = [];
		for (let i = 0; i < 40; i++) crowd.push(standing(i, 0.5 + i * 0.2, Math.sin(i * 1.7) * 0.9));
		const hitAt = (fps: number) => {
			const { stunts, hit } = counting();
			kicked({ stunts: () => stunts, drawn: always }, crowd, { ...KICK, power: 1 }).frames(4, fps);
			return hit();
		};
		const at60 = hitAt(60);
		expect(at60.length).toBeGreaterThan(5);
		expect(at60.length).toBeLessThan(crowd.length);
		expect(hitAt(30)).toEqual(at60);
		expect(hitAt(144)).toEqual(at60);
	});

	it('tests only the latest steps on a frame drawn long after the one before', () => {
		const { stunts, played } = counting();
		// Right by where it was kicked from, and passed long before the frame.
		const run = kicked({ stunts: () => stunts, drawn: always }, [standing(1, 0.8, 0)]);
		run.frames(0.6, 1 / 0.6);
		expect(played).toEqual([]);
		expect(LATEST * STEP).toBeLessThan(0.3);
		// The same, drawn at 60 frames a second.
		const { stunts: s, played: p } = counting();
		kicked({ stunts: () => s, drawn: always }, [standing(1, 0.8, 0)]).frames(0.6);
		expect(p).toHaveLength(1);
	});

	it('takes a hit only rolling at them hard enough', () => {
		const slow = (power: number) => {
			const { stunts, played } = counting();
			const roll = rollFrom({ ...KICK, power }, OPEN);
			// Just short of where it rests, on its way.
			kicked({ stunts: () => stunts, drawn: always }, [standing(1, roll.rest.x * 0.5 + TOUCH, 0)], {
				...KICK,
				power,
			}).frames(4);
			return played.length;
		};
		// A nudge at full pace still has a hit in it halfway; a tap barely rolling has none.
		expect(slow(0.45)).toBe(1);
		expect(slow(0.08)).toBe(0);
		expect(0.08 * BALL.speed).toBeLessThan(HARD);
	});
});
