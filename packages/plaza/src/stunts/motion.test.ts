import { describe, expect, it } from 'vitest';
import { TIP_PIVOT } from '../avatars/body';
import { PLAYER_GAIT } from '../avatars/gait';
import { facing, wrapAngle } from '../blend';
import { restPose } from '../avatars/pose';
import { closeUpFacing, closeUpSees } from '../camera/closeUp';
import { REACTION_SECONDS } from '../cues';
import { BASIN, FOUNTAIN, TABLE } from '../layout';
import { createPlazaGrid } from '../nav/walkable';
import { tableOf } from '../tables';
import { LAUNCH_SPOTS, STUNTS, stuntMove, type StuntMove } from './list';
import {
	applyStunt,
	arcAt,
	BLOWN,
	covered,
	CRICKETS,
	DIZZY,
	FLOATED,
	LAUNCH,
	launchTimes,
	landing,
	lookOnPose,
	onBody,
	paceWithin,
	PIE,
	PIE_AT,
	TOMATO_HITS,
	TOMATOES,
	TOMATOES_AT,
	restStunt,
	rimFor,
	RUN,
	runTime,
	SCORCHED,
	shownLength,
	SPRING,
	stillLookOn,
	stillPose,
	stuntBeats,
	stuntLength,
	stuntMood,
	stuntPose,
	type Place,
	type StuntPlace,
	type StuntPose,
	type RunBack,
	WATERMELON,
	WATERMELON_AT,
} from './motion';
import { routeBack, routeLength } from './route';

/** Every stunt, a launch to each of its spots. */
const EVERY: readonly StuntMove[] = [
	{ stunt: 'launched', to: 'fountain' },
	{ stunt: 'launched', to: 'rim' },
	{ stunt: 'blownBack' },
	{ stunt: 'scorched' },
	{ stunt: 'floated' },
	{ stunt: 'dizzy' },
	{ stunt: 'pie' },
	{ stunt: 'crickets' },
	{ stunt: 'tomatoes' },
	{ stunt: 'watermelon' },
];

/** A seat at the table, where a character sits facing the strip's camera. */
const seat = tableOf('games').seats[3] ?? { x: TABLE.centre.x, z: 4, facing: 0, height: 0.16 };
const SEATED: Place = { x: seat.x, y: seat.height, z: seat.z, facing: seat.facing };
/** A character standing on the paving, facing away from the camera. */
const STANDING: Place = { x: 1.5, y: 0, z: 5, facing: Math.PI };

const at = (place: Place, now: Place = place): StuntPlace => ({ from: place, now, ground: 0 });
const pose = (move: StuntMove, t: number, place: StuntPlace): StuntPose =>
	stuntPose(move, t, place, restStunt());
/** Where the character is drawn, `t` seconds into `move`. */
const drawn = (move: StuntMove, t: number, place: StuntPlace) => {
	const p = pose(move, t, place);
	return { x: place.now.x + p.x, y: place.now.y + p.y, z: place.now.z + p.z };
};
/** How far `p` is from the character's own pose, in every move it makes. */
const away = (p: StuntPose): number =>
	Math.max(
		Math.hypot(p.x, p.y, p.z),
		Math.abs(p.turn),
		Math.abs(Math.sin(p.tip / 2)),
		Math.abs(p.lean),
		Math.abs(p.roll),
		Math.abs(p.squash),
		Math.abs(p.hat),
		...p.feet.map(Math.abs),
		...p.arming,
		1 - p.eyes,
	);
const times = (move: StuntMove, step = 1 / 120): number[] => {
	const out: number[] = [];
	for (let t = 0; t < stuntLength(move); t += step) out.push(t);
	return out;
};

describe('the stunts', () => {
	it('are a closed list, a launch to the fountain or its rim, and nothing else draws', () => {
		expect(STUNTS).toEqual([
			'launched',
			'blownBack',
			'scorched',
			'floated',
			'dizzy',
			'pie',
			'crickets',
			'tomatoes',
			'watermelon',
		]);
		expect(LAUNCH_SPOTS).toEqual(['fountain', 'rim']);
		expect(stuntMove({ stunt: 'dizzy' })).toEqual({ stunt: 'dizzy' });
		expect(stuntMove({ stunt: 'launched', to: 'rim' })).toEqual({ stunt: 'launched', to: 'rim' });
		// Who it's for is no part of the move.
		expect(stuntMove({ stunt: 'floated', to: 'rim' })).toEqual({ stunt: 'floated' });
		for (const unknown of [
			{ stunt: 'cartwheel' },
			{ stunt: 'launched' },
			{ stunt: 'launched', to: 'moon' },
			{ stunt: 3 },
			{ stunt: null },
		])
			expect(stuntMove(unknown)).toBeNull();
	});

	it('each starts from its character’s own pose and ends back there, seated or standing', () => {
		for (const move of EVERY) {
			for (const place of [at(SEATED), at(STANDING)]) {
				expect(away(pose(move, 0, place)), move.stunt).toBeLessThan(1e-9);
				expect(away(pose(move, stuntLength(move) - 1e-6, place)), move.stunt).toBeLessThan(1e-3);
				expect(away(pose(move, stuntLength(move), place)), move.stunt).toBe(0);
			}
		}
	});

	it('moves on without a snap, but where a landing squashes it', () => {
		const step = 1 / 120;
		// Played to no side, and to the close-up's side, whichever way that is from the seat.
		const sides = [undefined, 0, 1.6, Math.PI, -2.4].map((turn) =>
			turn === undefined ? at(SEATED) : { ...at(SEATED), shownTo: SEATED.facing + turn },
		);
		for (const move of EVERY) {
			for (const place of sides) {
				let before = pose(move, 0, place);
				for (const t of times(move, step).slice(1)) {
					const now = pose(move, t, place);
					const said = `${move.stunt} ${t} to ${place.shownTo}`;
					// At 120 fps, no more than a launch's flight covers in a step, nor than a tumble turns.
					expect(
						Math.hypot(now.x - before.x, now.y - before.y, now.z - before.z),
						said,
					).toBeLessThan(0.25);
					expect(Math.abs(wrapAngle(now.tip - before.tip)), said).toBeLessThan(0.12);
					expect(Math.abs(wrapAngle(now.turn - before.turn)), said).toBeLessThan(0.3);
					before = now;
				}
			}
		}
	});

	it('throws a launch off its pouf with a spring: nothing lifts it before, it sinks in, then it flies', () => {
		for (const to of LAUNCH_SPOTS) {
			const move: StuntMove = { stunt: 'launched', to };
			const place = at(SEATED);
			const { pop, off } = launchTimes(to);
			// Where it sat until the spring throws it: never over it, and at its spot.
			for (const t of times(move).filter((t) => t < pop)) {
				const where = drawn(move, t, place);
				expect(where.y, `${to} ${t}`).toBeLessThanOrEqual(SEATED.y + 1e-9);
				expect(Math.hypot(where.x - SEATED.x, where.z - SEATED.z)).toBeLessThan(1e-9);
			}
			// Sunk into its pouf as the spring winds, squashed.
			expect(drawn(move, pop - 1e-6, place).y).toBeCloseTo(SEATED.y - SPRING.press, 4);
			expect(pose(move, pop - 1e-6, place).squash).toBeGreaterThan(0.25);
			// Thrown straight up by it, stretched as it leaves.
			const thrown = drawn(move, off - 1e-6, place);
			expect(thrown.y).toBeCloseTo(SEATED.y + SPRING.reach, 2);
			expect(Math.hypot(thrown.x - SEATED.x, thrown.z - SEATED.z)).toBeLessThan(1e-9);
			expect(pose(move, off - 0.01, place).squash).toBeLessThan(-0.2);
		}
	});

	it('flings a launch along an arc into the fountain’s water, out onto its rim, and back to the seat', () => {
		const move: StuntMove = { stunt: 'launched', to: 'fountain' };
		const place = at(SEATED);
		const { land: landed } = launchTimes('fountain');
		const spot = landing('fountain', SEATED);
		// In the water, between its middle and its rim, sunk to its middle.
		const inWater = drawn(move, landed + 0.01, place);
		expect(Math.hypot(inWater.x - FOUNTAIN.x, inWater.z - FOUNTAIN.z)).toBeLessThan(
			BASIN.inner - 0.4,
		);
		expect(inWater.x).toBeCloseTo(spot.x, 1);
		expect(inWater.y).toBeLessThan(BASIN.water);
		// High over the plaza on its way, never under the ground.
		let highest = 0;
		for (const t of times(move)) {
			const { y } = drawn(move, t, place);
			// Never under where it flies from or lands.
			if (t < landed) expect(y).toBeGreaterThanOrEqual(spot.y - 1e-9);
			highest = Math.max(highest, y);
		}
		expect(highest).toBeGreaterThan(1.4);
		// Out on the rim, on the side it flew from, shaking off.
		const rim = rimFor(SEATED);
		const out = drawn(move, landed + LAUNCH.bob + LAUNCH.climb + 0.1, place);
		expect(out.x).toBeCloseTo(rim.x, 5);
		expect(out.y).toBeCloseTo(BASIN.top, 5);
		expect(Math.hypot(rim.x - SEATED.x, rim.z - SEATED.z)).toBeLessThan(
			Math.hypot(FOUNTAIN.x - SEATED.x, FOUNTAIN.z - SEATED.z),
		);
		// Back where it sat.
		const end = drawn(move, stuntLength(move) - 1e-6, place);
		expect(end.x).toBeCloseTo(SEATED.x, 3);
		expect(end.y).toBeCloseTo(SEATED.y, 3);
		expect(end.z).toBeCloseTo(SEATED.z, 3);
	});

	it('lands a launch to the rim on its feet there, arms up and grinning, then back where it stood', () => {
		const move: StuntMove = { stunt: 'launched', to: 'rim' };
		const place = at(STANDING);
		const { land: landed, back } = launchTimes('rim');
		const on = drawn(move, landed + LAUNCH.tada / 2, place);
		const rim = landing('rim', STANDING);
		expect(on).toEqual({ x: rim.x, y: BASIN.top, z: rim.z });
		const p = pose(move, landed + LAUNCH.tada / 2, place);
		expect(p.arming).toEqual([1, 1]);
		expect(p.arms[0]).toBeGreaterThan(2.4);
		expect(p.tip).toBe(0);
		expect(stuntMood(move, landed - 0.1)).toBe('wow');
		expect(stuntMood(move, landed + 0.1)).toBe('grin');
		// Running back, alarmed again.
		expect(stuntMood(move, back + 0.1)).toBe('wow');
	});

	it('brings a launch back to where the room has the character as it ends, not where it was', () => {
		const move: StuntMove = { stunt: 'launched', to: 'rim' };
		const moved: Place = { ...SEATED, x: SEATED.x + 1.2, z: SEATED.z - 0.4 };
		const place = at(SEATED, moved);
		const end = drawn(move, stuntLength(move) - 1e-6, place);
		expect(end.x).toBeCloseTo(moved.x, 3);
		expect(end.z).toBeCloseTo(moved.z, 3);
	});

	it('blows a character back off its pouf onto the ground behind, legs up, and back onto it', () => {
		const move: StuntMove = { stunt: 'blownBack' };
		const place = at(SEATED);
		const lying = pose(move, BLOWN.fall + BLOWN.lie / 2, place);
		expect(lying.tip).toBeLessThan(-1.8);
		// On the ground, behind where it faced.
		expect(SEATED.y + lying.y).toBeCloseTo(0, 5);
		const ahead = { x: Math.sin(SEATED.facing), z: Math.cos(SEATED.facing) };
		expect(lying.x * ahead.x + lying.z * ahead.z).toBeCloseTo(-0.6, 5);
		// Its legs kicking in the air.
		const kicks = times(move).filter((t) => t > BLOWN.fall && t < BLOWN.fall + BLOWN.lie);
		expect(Math.max(...kicks.map((t) => pose(move, t, place).feet[0]))).toBeGreaterThan(0.2);
		const end = pose(move, stuntLength(move) - 1e-6, place);
		expect(away(end)).toBeLessThan(1e-3);
	});

	it('scorches a character: a jolt, its hat knocked up and back down, a daze, then itself again', () => {
		const move: StuntMove = { stunt: 'scorched' };
		const place = at(STANDING);
		const hats = times(move).map((t) => pose(move, t, place).hat);
		expect(Math.max(...hats)).toBeGreaterThan(0.5);
		expect(pose(move, SCORCHED.hat, place).hat).toBe(0);
		expect(pose(move, SCORCHED.shock + 0.5, place).eyes).toBeLessThan(0.7);
		expect(stuntMood(move, 0)).toBe('wow');
		expect(stuntMood(move, SCORCHED.shock + 0.1)).toBe('sus');
	});

	it('floats a character up holding a balloon in one hand, and back down to where it was', () => {
		const move: StuntMove = { stunt: 'floated' };
		const place = at(SEATED);
		const high = pose(move, FLOATED.grow + FLOATED.rise + FLOATED.drift / 2, place);
		expect(high.y).toBeGreaterThan(1.4);
		expect(high.arming).toEqual([0, 1]);
		expect(high.arms[1]).toBeGreaterThan(2.4);
		expect(away(pose(move, stuntLength(move) - 1e-6, place))).toBeLessThan(1e-3);
	});

	it('wobbles a dizzy character round, its eyes half shut, never moving it off its spot', () => {
		const move: StuntMove = { stunt: 'dizzy' };
		const place = at(STANDING);
		const rolls = times(move).map((t) => pose(move, t, place));
		expect(Math.max(...rolls.map((p) => Math.abs(p.roll)))).toBeGreaterThan(0.15);
		expect(Math.min(...rolls.map((p) => p.eyes))).toBeLessThan(0.6);
		for (const p of rolls) expect(Math.hypot(p.x, p.y, p.z)).toBe(0);
		expect(stuntLength(move)).toBe(DIZZY.length);
	});

	it('throws a pie in a character’s face: a flinch, knocked back, frozen, deadpan, shaking it off', () => {
		const move: StuntMove = { stunt: 'pie' };
		const place = at(SEATED);
		const poses = times(move).map((t) => [t, pose(move, t, place)] as const);
		// Never moved off its spot: the pie comes to it.
		for (const [, p] of poses) expect(Math.hypot(p.x, p.y, p.z)).toBe(0);
		// Leaning away and its arms coming up as it comes, then knocked back as it hits.
		const coming = pose(move, PIE_AT.hit - 0.01, place);
		expect(coming.lean).toBeLessThan(-0.05);
		expect(coming.arming[0]).toBeGreaterThan(0.4);
		const knocked = Math.min(
			...poses.filter(([t]) => t >= PIE_AT.hit && t < PIE_AT.hit + 0.15).map(([, p]) => p.lean),
		);
		expect(knocked).toBeLessThan(-0.3);
		// Frozen stiff under the plate, its arms out.
		const frozen = pose(move, PIE_AT.slide, place);
		expect(frozen.arms[0]).toBeGreaterThan(1.5);
		expect(frozen.arming).toEqual([1, 1]);
		// Deadpan in the cream once the plate drops, its eyes half open, blinking twice.
		const deadpan = poses.filter(([t]) => t >= PIE_AT.drop + 0.1 && t < PIE_AT.shake);
		expect(Math.max(...deadpan.map(([, p]) => p.eyes))).toBeLessThan(0.7);
		const shut = deadpan.filter(([, p]) => p.eyes < 0.2).map(([t]) => t);
		expect(shut.length).toBeGreaterThan(0);
		expect(Math.max(...shut) - Math.min(...shut)).toBeGreaterThan(0.2);
		expect(stuntMood(move, 0)).toBe('wow');
		expect(stuntMood(move, PIE_AT.drop + 0.1)).toBe('sus');
		// Shaking the cream off, to and fro.
		const shaking = poses.filter(([t]) => t >= PIE_AT.shake && t < PIE_AT.settle);
		expect(Math.max(...shaking.map(([, p]) => p.turn))).toBeGreaterThan(0.3);
		expect(Math.min(...shaking.map(([, p]) => p.turn))).toBeLessThan(-0.3);
		// Within a reaction's time, so that it plays whole as news.
		expect(stuntLength(move)).toBeCloseTo(
			PIE.fly + PIE.stick + PIE.slide + PIE.deadpan + PIE.shake + PIE.settle,
			9,
		);
		expect(stuntLength(move)).toBeLessThanOrEqual(REACTION_SECONDS);
	});

	it('drops a watermelon on a character: looking up, squashed into its seat, popping back up under half of it', () => {
		const move: StuntMove = { stunt: 'watermelon' };
		const place = at(SEATED);
		const { hit, split, up, worn, off } = WATERMELON_AT;
		const poses = times(move).map((t) => [t, pose(move, t, place)] as const);
		// Never moved off its spot: the watermelon comes to it.
		for (const [, p] of poses) expect(Math.hypot(p.x, p.z)).toBe(0);
		// Looking up at it as it falls, wide-eyed.
		const looking = pose(move, hit - 0.02, place);
		expect(looking.lean).toBeLessThan(-0.12);
		expect(stuntMood(move, hit - 0.02)).toBe('wow');
		// Squashed into its seat as it hits, its eyes shut.
		const squashed = pose(move, (split + up) / 2, place);
		expect(squashed.squash).toBeGreaterThan(0.3);
		expect(squashed.y).toBeLessThan(-0.05);
		expect(squashed.eyes).toBeLessThan(0.2);
		// Popping back up, stretched past its height.
		const popping = poses.filter(([t]) => t >= up && t < worn).map(([, p]) => p.squash);
		expect(Math.min(...popping)).toBeLessThan(-0.05);
		// Deadpan under it, then itself again as it goes.
		expect(pose(move, (worn + off) / 2, place).eyes).toBeLessThan(0.7);
		expect(stuntMood(move, worn + 0.1)).toBe('sus');
		expect(stuntLength(move)).toBe(WATERMELON.length);
		expect(stuntLength(move)).toBeLessThanOrEqual(REACTION_SECONDS);
	});

	it('covers what a character wears on its head while the half sits on it, or all along with less motion', () => {
		const move: StuntMove = { stunt: 'watermelon' };
		const { split, off } = WATERMELON_AT;
		expect(covered(move, split - 0.01, false)).toBe(false);
		expect(covered(move, split, false)).toBe(true);
		expect(covered(move, off - 0.01, false)).toBe(true);
		expect(covered(move, off, false)).toBe(false);
		expect(covered(move, 0, true)).toBe(true);
		for (const other of EVERY.filter(({ stunt }) => stunt !== 'watermelon')) {
			expect(covered(other, 1, false)).toBe(false);
			expect(covered(other, 1, true)).toBe(false);
		}
	});

	it('shrinks one alone with the crickets into its seat, hunched and glancing round, never off its spot', () => {
		const move: StuntMove = { stunt: 'crickets' };
		const place = at(SEATED);
		const poses = times(move).map((t) => pose(move, t, place));
		const shrunk = pose(move, CRICKETS.start + CRICKETS.shrink + 0.2, place);
		expect(shrunk.y).toBeLessThan(-0.05);
		expect(shrunk.squash).toBeGreaterThan(0.1);
		expect(shrunk.lean).toBeGreaterThan(0.1);
		expect(shrunk.eyes).toBeLessThan(0.8);
		// Its arms tucked in at its sides.
		expect(shrunk.arms).toEqual([0, 0]);
		expect(Math.min(...shrunk.arming)).toBeGreaterThan(0.9);
		// Glancing to one side and the other.
		const turns = poses.map((p) => p.turn);
		expect(Math.max(...turns)).toBeGreaterThan(0.2);
		expect(Math.min(...turns)).toBeLessThan(-0.2);
		for (const p of poses) expect(Math.hypot(p.x, p.z)).toBe(0);
		// Startled as the spotlight drops on it, then sheepish.
		expect(stuntMood(move, 0)).toBe('wow');
		expect(stuntMood(move, CRICKETS.start + 0.1)).toBe('sus');
		expect(stuntLength(move)).toBe(CRICKETS.length);
	});

	it('pelts a character with tomatoes: shielding its face, jolted by each hit, then wiping it', () => {
		const move: StuntMove = { stunt: 'tomatoes' };
		const place = at(SEATED);
		const poses = times(move).map((t) => [t, pose(move, t, place)] as const);
		// Never moved off its spot: the tomatoes come to it.
		for (const [, p] of poses) expect(Math.hypot(p.x, p.y, p.z)).toBe(0);
		// Its arms up and forward before its face, its head turned away, its eyes shut, as they come.
		const shielding = pose(move, TOMATO_HITS[0] ?? 0, place);
		expect(shielding.arming).toEqual([1, 1]);
		expect(Math.min(...shielding.arms)).toBeGreaterThan(2);
		expect(Math.min(...shielding.reach)).toBeGreaterThan(0.8);
		expect(shielding.turn).toBeLessThan(-0.2);
		expect(shielding.eyes).toBeLessThan(0.4);
		// Each hit jolts it back, squashed, within a quarter second of it.
		for (const hit of TOMATO_HITS) {
			const jolts = poses.filter(([t]) => t > hit && t < hit + 0.25).map(([, p]) => p.squash);
			expect(Math.max(...jolts)).toBeGreaterThan(0.05);
		}
		// Wiping its face with one hand, to and fro, the other down.
		const wiping = poses.filter(([t]) => t >= TOMATOES_AT.wipe && t < TOMATOES_AT.settle);
		const swings = wiping.map(([, p]) => p.reach[1]);
		expect(Math.max(...swings) - Math.min(...swings)).toBeGreaterThan(0.4);
		for (const [, p] of wiping) expect(p.arms[0]).toBeLessThan(p.arms[1]);
		expect(stuntMood(move, 0)).toBe('wow');
		expect(stuntMood(move, TOMATOES_AT.wipe)).toBe('sus');
		// Every hit within the time it shields its face, and the whole within a reaction's time.
		for (const hit of TOMATO_HITS) expect(hit).toBeLessThan(TOMATOES.shield);
		expect(stuntLength(move)).toBeCloseTo(TOMATOES_AT.end, 9);
		expect(stuntLength(move)).toBeLessThanOrEqual(REACTION_SECONDS);
	});

	it('shows no longer than the time it’s given, quickened to fit and never slowed', () => {
		for (const move of EVERY) {
			for (const within of [1.2, 2.5, 3.5]) {
				expect(shownLength(move) / paceWithin(move, within)).toBeLessThanOrEqual(within + 1e-9);
			}
			expect(paceWithin(move, Number.POSITIVE_INFINITY)).toBe(1);
			expect(paceWithin(move, 100)).toBe(1);
		}
		// Each fits in a moment grown on the strip and held its longest, the way it plays there: all
		// of it, but a launch, whose run back sets off in it and goes on after it.
		for (const move of EVERY) expect(shownLength(move)).toBeLessThanOrEqual(3.5);
		for (const move of EVERY.filter(({ stunt }) => stunt !== 'launched'))
			expect(shownLength(move)).toBe(stuntLength(move));
		for (const to of LAUNCH_SPOTS)
			expect(shownLength({ stunt: 'launched', to })).toBe(launchTimes(to).back + RUN.shown);
	});

	it('makes its sounds within its time, the launch’s landing by where it lands', () => {
		for (const move of EVERY) {
			const beats = stuntBeats(move);
			expect(beats.length).toBeGreaterThan(0);
			for (const { at: when } of beats) {
				expect(when).toBeGreaterThanOrEqual(0);
				expect(when).toBeLessThan(stuntLength(move));
			}
		}
		const sounds = (move: StuntMove) => stuntBeats(move).map(({ sound }) => sound);
		// A launch: the spring, the whoosh off it, where it lands, and plopping back.
		expect(sounds({ stunt: 'launched', to: 'fountain' })).toEqual([
			'boing',
			'whoosh',
			'splash',
			'thud',
		]);
		expect(sounds({ stunt: 'launched', to: 'rim' })).toEqual(['boing', 'whoosh', 'thud', 'thud']);
		expect(stuntBeats({ stunt: 'launched', to: 'rim' })[0]?.at).toBe(launchTimes('rim').pop);
		// Run back, it plops back as it gets there.
		const back = {
			route: [
				{ x: 0, z: 0 },
				{ x: 3, z: 0 },
			],
			time: 2,
		};
		const move: StuntMove = { stunt: 'launched', to: 'fountain' };
		expect(stuntBeats(move, back).at(-1)?.at).toBe(launchTimes('fountain').back + 2);
		expect(sounds({ stunt: 'dizzy' })).toEqual(['boing']);
		// Tomatoes: a few soft whooshes, and a splat as each hits.
		const volley = sounds({ stunt: 'tomatoes' });
		expect(volley.filter((sound) => sound === 'splat')).toHaveLength(TOMATO_HITS.length);
		expect(volley.filter((sound) => sound === 'whoosh').length).toBeLessThan(TOMATO_HITS.length);
		expect(stuntBeats({ stunt: 'tomatoes' }).map(({ at: when }) => when)).toEqual(
			[...stuntBeats({ stunt: 'tomatoes' })].map(({ at: when }) => when).sort((a, b) => a - b),
		);
		// A pie: the whoosh of its throw, and the splat as it hits.
		expect(stuntBeats({ stunt: 'pie' })).toEqual([
			{ at: 0, sound: 'whoosh' },
			{ at: PIE_AT.hit, sound: 'splat' },
		]);
		// A cricket chirping again and again, and the tumbleweed's rustle as it rolls past.
		expect(sounds({ stunt: 'crickets' })).toEqual(['chirp', 'rustle', 'chirp', 'chirp']);
		// A watermelon: the whistle as it falls, the bonk as it hits, and the crack as it splits.
		expect(stuntBeats({ stunt: 'watermelon' })).toEqual([
			{ at: 0, sound: 'fall' },
			{ at: WATERMELON_AT.hit, sound: 'bonk' },
			{ at: WATERMELON_AT.split, sound: 'crack' },
		]);
		expect(stuntBeats({ stunt: 'crickets' }).find(({ sound }) => sound === 'rustle')?.at).toBe(
			CRICKETS.roll,
		);
	});

	it('holds a still pose with less motion: where the character is, never moved off it', () => {
		for (const move of EVERY) {
			const still = stillPose(move, restStunt());
			expect(Math.hypot(still.x, still.y, still.z)).toBe(0);
			expect(Math.abs(still.tip)).toBeLessThan(0.5);
			expect(still.turn).toBe(0);
			expect(away(still)).toBeGreaterThan(0);
		}
	});

	it('draws over a pose as far as its weight, and leaves it be at none', () => {
		const p = pose({ stunt: 'blownBack' }, BLOWN.fall + 0.5, at(SEATED));
		const own = {
			...restPose(),
			x: SEATED.x,
			y: SEATED.y,
			z: SEATED.z,
			arms: [0.45, 0.45] as [number, number],
		};
		const full = {
			...own,
			arms: [...own.arms] as [number, number],
			reach: [0, 0] as [number, number],
			feet: [0, 0] as [number, number],
		};
		applyStunt(p, full, 1);
		expect(full.tip).toBeCloseTo(p.tip, 9);
		expect(full.arms[0]).toBeCloseTo(p.arms[0], 9);
		const half = {
			...own,
			arms: [...own.arms] as [number, number],
			reach: [0, 0] as [number, number],
			feet: [0, 0] as [number, number],
		};
		applyStunt(p, half, 0.5);
		expect(half.tip).toBeCloseTo(p.tip / 2, 9);
		const none = {
			...own,
			arms: [...own.arms] as [number, number],
			reach: [0, 0] as [number, number],
			feet: [0, 0] as [number, number],
		};
		applyStunt(p, none, 0);
		expect(none).toEqual({ ...own, reach: [0, 0], feet: [0, 0] });
	});

	it('finds a point of the body as its pose draws it, tipped over or not', () => {
		const upright = { ...restPose(), x: 2, y: 0.5, z: -1, facing: Math.PI / 2 };
		expect(onBody(upright, 1)).toEqual({ x: 2, y: 1.5, z: -1 });
		const ahead = onBody(upright, 0, 1);
		expect(ahead.x).toBeCloseTo(3, 9);
		expect(ahead.z).toBeCloseTo(-1, 9);
		// On its back: its head behind it, as low as its middle.
		const lying = { ...restPose(), tip: -Math.PI / 2 };
		const head = onBody(lying, TIP_PIVOT + 0.5);
		expect(head.y).toBeCloseTo(TIP_PIVOT, 9);
		expect(head.z).toBeCloseTo(-0.5, 9);
	});

	it('throws along an arc from one end to the other, over the higher by its peak', () => {
		const a = { x: 0, y: 0.16, z: 0 };
		const b = { x: 8, y: -0.15, z: 2 };
		const start = arcAt(a, b, 2, 0);
		expect(start.x).toBe(a.x);
		expect(start.y).toBeCloseTo(a.y, 9);
		const end = arcAt(a, b, 2, 1);
		expect(end.x).toBeCloseTo(b.x, 9);
		expect(end.y).toBeCloseTo(b.y, 9);
		let top = -Infinity;
		for (let u = 0; u <= 1; u += 0.01) top = Math.max(top, arcAt(a, b, 2, u).y);
		expect(top).toBeCloseTo(2.16, 2);
	});
});

describe('looking on at one alone with the crickets', () => {
	const PLACES: readonly Place[] = tableOf('games').seats.map((s) => ({
		x: s.x,
		y: s.height,
		z: s.z,
		facing: s.facing,
	}));
	/** Each seat that looks on at the one at `alone`, with where it sits. */
	const lookingOn = (alone: number) =>
		PLACES.flatMap((now, i) => (i === alone ? [] : [{ now, i }]));

	it('turns everyone else at the table to stare at them, its face never turned from the camera, and back', () => {
		for (const alone of [0, 3, PLACES.length - 1]) {
			const toward = PLACES[alone];
			if (!toward) continue;
			for (const { now, i } of lookingOn(alone)) {
				const said = `seat ${i} at seat ${alone}`;
				expect(away(lookOnPose(0, toward, now, restStunt())), said).toBe(0);
				const staring = lookOnPose(CRICKETS.rise - 0.1, toward, now, restStunt());
				const way = facing(now.x, now.z, toward.x, toward.z);
				// Nearer facing them than it sat, and well round.
				expect(Math.abs(wrapAngle(now.facing + staring.turn - way)), said).toBeLessThan(
					Math.abs(wrapAngle(now.facing - way)),
				);
				expect(Math.abs(staring.turn), said).toBeGreaterThan(0.4);
				expect(Math.abs(staring.turn), said).toBeLessThanOrEqual(1.2);
				expect(staring.lean, said).toBeGreaterThan(0);
				expect(Math.hypot(staring.x, staring.y, staring.z), said).toBe(0);
				// Back as they come back up.
				const end = lookOnPose(CRICKETS.length - 1e-6, toward, now, restStunt());
				expect(away(end), said).toBeLessThan(1e-3);
				expect(away(lookOnPose(CRICKETS.length, toward, now, restStunt())), said).toBe(0);
			}
		}
	});

	it('turns without a snap', () => {
		const toward = PLACES[0];
		if (!toward) throw new Error('no seat');
		for (const { now } of lookingOn(0)) {
			let before = lookOnPose(0, toward, now, restStunt()).turn;
			for (let t = 1 / 120; t < CRICKETS.length; t += 1 / 120) {
				const turn = lookOnPose(t, toward, now, restStunt()).turn;
				expect(Math.abs(turn - before)).toBeLessThan(0.1);
				before = turn;
			}
		}
	});

	it('holds the stare still with less motion, never moved off its spot', () => {
		const toward = PLACES[0];
		const now = PLACES[1];
		if (!toward || !now) throw new Error('no seat');
		const still = stillLookOn(toward, now, restStunt());
		expect(Math.hypot(still.x, still.y, still.z)).toBe(0);
		expect(still.turn).toBeCloseTo(
			lookOnPose(CRICKETS.rise - 0.1, toward, now, restStunt()).turn,
			6,
		);
	});
});

describe('a launch from a seat at the table, in close-up', () => {
	const table = tableOf('games');
	// Each seat, where its character sits facing the strip's camera, and the way they face to face
	// the close-up's camera, which looks at them from that side.
	const SEATS = table.seats.map((s) => ({
		place: { x: s.x, y: s.height, z: s.z, facing: s.facing },
		shownTo: closeUpFacing(table, { x: s.x, y: s.height, z: s.z }),
	}));
	/** How far off facing the camera a launch's moves there turn it at most: its shake. */
	const SHAKE = 0.6;

	it('lands on the side of the fountain the close-up looks from, facing it, and faces it there until it hops back', () => {
		// Each seat whose launch shows the fountain before them, a tree or a post, or their back, at any
		// moment there.
		const wrong: string[] = [];
		for (const to of LAUNCH_SPOTS) {
			const move: StuntMove = { stunt: 'launched', to };
			const { land: landed, back: hops } = launchTimes(to);
			SEATS.forEach(({ place, shownTo }, i) => {
				// Its own pose turned to the strip's camera or not: the way it faces there is the same.
				for (const facing of [place.facing, place.facing + 0.5]) {
					const now = { ...place, facing };
					const there: StuntPlace = { from: now, now, ground: 0, shownTo };
					const camera = { x: Math.sin(shownTo), z: Math.cos(shownTo) };
					for (let t = landed; t < hops; t += 0.02) {
						const p = pose(move, t, there);
						const x = now.x + p.x;
						const z = now.z + p.z;
						// The fountain's middle behind them as the camera looks, so nothing of it before them.
						const before = (FOUNTAIN.x - x) * camera.x + (FOUNTAIN.z - z) * camera.z >= 0;
						const away = Math.abs(wrapAngle(facing + p.turn - shownTo)) > SHAKE;
						const hidden = !closeUpSees({ x, z }, shownTo);
						if (before || away || hidden) {
							wrong.push(
								`seat ${i} to the ${to}${before ? ', the fountain before them' : ''}${hidden ? ', a tree or a post before them' : ''}${away ? ', turned away' : ''}`,
							);
							break;
						}
					}
				}
			});
		}
		expect([...new Set(wrong)]).toEqual([]);
	});

	it('lands beside the fountain, not past it, from a seat that faces it straight on', () => {
		// The camera looks at them from the way they face, past the fountain: their own side of it is
		// its far side as the camera looks.
		const from: Place = { x: FOUNTAIN.x, y: 0.16, z: FOUNTAIN.z - 8, facing: 0 };
		for (const to of LAUNCH_SPOTS) {
			const spot = landing(to, from, 0);
			const out = Math.hypot(spot.x - FOUNTAIN.x, spot.z - FOUNTAIN.z);
			// At its side, the fountain's middle a little behind them, as far out as ever.
			expect(spot.z).toBeGreaterThan(FOUNTAIN.z);
			expect(Math.abs(spot.x - FOUNTAIN.x)).toBeGreaterThan(0.9 * out);
			const plain = landing(to, from);
			expect(out).toBeCloseTo(Math.hypot(plain.x - FOUNTAIN.x, plain.z - FOUNTAIN.z), 9);
			expect(spot.y).toBe(plain.y);
		}
		// Without the close-up's side, as for one at no table, on the side it flew from.
		expect(landing('rim', from).z).toBeLessThan(FOUNTAIN.z);
	});
});

describe('a launch’s run back', () => {
	const table = tableOf('games');
	const grid = createPlazaGrid();
	/** Each seat of the games' table, where its character sits, and the side its close-up looks from. */
	const SEATS = table.seats.map((s) => {
		const place: Place = { x: s.x, y: s.height, z: s.z, facing: s.facing };
		return { place, shownTo: closeUpFacing(table, place) };
	});
	/** The way back from where a launch from `place` climbs out, to the side `shownTo`, to `place`. */
	const wayBack = (place: Place, shownTo: number) => routeBack(grid, rimFor(place, shownTo), place);
	/** `place`'s launch to `to`, run back along its way at its own pace, or by `until`. */
	const run = (
		to: (typeof LAUNCH_SPOTS)[number],
		place: Place,
		shownTo: number,
		until?: number,
	) => {
		const route = wayBack(place, shownTo);
		const back: RunBack = { route, time: runTime(to, routeLength(route), 1, until) };
		const there: StuntPlace = { from: place, now: place, ground: 0, shownTo, back };
		return { move: { stunt: 'launched', to } as StuntMove, there, back };
	};

	it('finds the same way back from the same news on every screen, from every seat', () => {
		const other = createPlazaGrid();
		for (const { place, shownTo } of SEATS) {
			const route = wayBack(place, shownTo);
			expect(route.length).toBeGreaterThan(1);
			expect(routeBack(other, rimFor(place, shownTo), place)).toEqual(route);
			// From where it climbs out onto the rim, to its seat.
			expect(route[0]).toEqual({ x: rimFor(place, shownTo).x, z: rimFor(place, shownTo).z });
			expect(route.at(-1)).toEqual({ x: place.x, z: place.z });
		}
	});

	it('runs back on foot along the way, faster than a walk, on the ground, and sits where it was', () => {
		for (const to of LAUNCH_SPOTS) {
			for (const [i, { place, shownTo }] of SEATS.entries()) {
				const { move, there, back } = run(to, place, shownTo);
				const from = launchTimes(to).back;
				const said = `seat ${i} to the ${to}`;
				// Faster than anyone walks.
				expect(routeLength(back.route) / back.time, said).toBeGreaterThan(PLAYER_GAIT.speed);
				let stepping = 0;
				for (let t = from; t < from + back.time; t += 1 / 60) {
					const where = drawn(move, t, there);
					// On foot: never higher than off the rim's top with a hop, nothing carrying it.
					expect(where.y, said).toBeLessThan(BASIN.top + 0.3);
					// Off the rim and onto the paving, it keeps to free ground, but where it gets back.
					const home = Math.hypot(where.x - place.x, where.z - place.z) < 0.9;
					const rim = Math.hypot(where.x - FOUNTAIN.x, where.z - FOUNTAIN.z) < 2.3;
					if (!home && !rim) expect(grid.isFree(where.x, where.z), `${said} ${t}`).toBe(true);
					stepping = Math.max(stepping, Math.abs(pose(move, t, there).feet[0]));
				}
				// Its feet going.
				expect(stepping, said).toBeGreaterThan(0.1);
				// Back where it sat, as it sat.
				const end = stuntLength(move, back);
				const sat = drawn(move, end - 1e-6, there);
				expect(sat.x).toBeCloseTo(place.x, 3);
				expect(sat.y).toBeCloseTo(place.y, 3);
				expect(sat.z).toBeCloseTo(place.z, 3);
				expect(away(pose(move, end - 1e-6, there)), said).toBeLessThan(1e-3);
				expect(away(pose(move, end, there))).toBe(0);
			}
		}
	});

	it('moves on without a snap as it runs back, nor as it sets off or sits', () => {
		for (const to of LAUNCH_SPOTS) {
			for (const { place, shownTo } of SEATS) {
				const { move, there, back } = run(to, place, shownTo);
				let before = pose(move, launchTimes(to).back - 0.1, there);
				for (let t = launchTimes(to).back - 0.1; t < stuntLength(move, back); t += 1 / 120) {
					const now = pose(move, t, there);
					expect(Math.hypot(now.x - before.x, now.y - before.y, now.z - before.z)).toBeLessThan(
						0.1,
					);
					expect(Math.abs(wrapAngle(now.turn - before.turn))).toBeLessThan(0.3);
					for (const k of [0, 1] as const)
						expect(
							Math.abs(now.arms[k] * now.arming[k] - before.arms[k] * before.arming[k]),
						).toBeLessThan(0.3);
					before = now;
				}
			}
		}
	});

	it('is back by the phase’s end, running quicker to be, from every seat', () => {
		for (const to of LAUNCH_SPOTS) {
			const move: StuntMove = { stunt: 'launched', to };
			for (const within of [1.9, 2.5, 3.5]) {
				const pace = paceWithin(move, within);
				const leaves = (launchTimes(to).back + LAUNCH.settle) / pace;
				for (const { place, shownTo } of SEATS) {
					const route = wayBack(place, shownTo);
					const length = routeLength(route);
					for (const until of [leaves + RUN.least, within + 1, within + 2.5, 8, 12]) {
						const back = { route, time: runTime(to, length, pace, until) };
						// Over, back and settled, by then.
						expect(stuntLength(move, back) / pace).toBeLessThanOrEqual(until + 1e-9);
					}
					// With all the time it needs, at its own speed.
					const free = runTime(to, length, pace);
					expect(free / pace).toBeCloseTo(length / RUN.speed, 9);
					expect(runTime(to, length, pace, 60)).toBeCloseTo(free, 9);
				}
				// With no time left, never quicker than its least.
				expect(runTime(to, 12, pace, 0) / pace).toBeCloseTo(RUN.least, 9);
			}
		}
	});

	it('hops back where no way back is found, as it did', () => {
		for (const to of LAUNCH_SPOTS) {
			const move: StuntMove = { stunt: 'launched', to };
			const none: StuntPlace = { ...at(SEATED), back: null };
			const end = drawn(move, stuntLength(move) - 1e-6, none);
			expect(end.x).toBeCloseTo(SEATED.x, 3);
			expect(end.z).toBeCloseTo(SEATED.z, 3);
			expect(stuntLength(move, null)).toBe(stuntLength(move));
		}
	});
});
