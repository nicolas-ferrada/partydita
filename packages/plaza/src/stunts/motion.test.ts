import { describe, expect, it } from 'vitest';
import { TIP_PIVOT } from '../avatars/body';
import { wrapAngle } from '../blend';
import { restPose } from '../avatars/pose';
import { closeUpFacing, closeUpSees } from '../camera/closeUp';
import { BASIN, FOUNTAIN, TABLE } from '../layout';
import { tableOf } from '../tables';
import { LAUNCH_SPOTS, STUNTS, stuntMove, type StuntMove } from './list';
import {
	applyStunt,
	arcAt,
	BLOWN,
	DIZZY,
	FLOATED,
	LAUNCH,
	landing,
	onBody,
	paceWithin,
	restStunt,
	rimFor,
	SCORCHED,
	stillPose,
	stuntBeats,
	stuntLength,
	stuntMood,
	stuntPose,
	type Place,
	type StuntPlace,
	type StuntPose,
} from './motion';

/** Every stunt, a launch to each of its spots. */
const EVERY: readonly StuntMove[] = [
	{ stunt: 'launched', to: 'fountain' },
	{ stunt: 'launched', to: 'rim' },
	{ stunt: 'blownBack' },
	{ stunt: 'scorched' },
	{ stunt: 'floated' },
	{ stunt: 'dizzy' },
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
		expect(STUNTS).toEqual(['launched', 'blownBack', 'scorched', 'floated', 'dizzy']);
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

	it('flings a launch along an arc into the fountain’s water, out onto its rim, and back to the seat', () => {
		const move: StuntMove = { stunt: 'launched', to: 'fountain' };
		const place = at(SEATED);
		const landed = LAUNCH.wind + LAUNCH.fly;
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
		const landed = LAUNCH.wind + LAUNCH.fly;
		const on = drawn(move, landed + LAUNCH.tada / 2, place);
		const rim = landing('rim', STANDING);
		expect(on).toEqual({ x: rim.x, y: BASIN.top, z: rim.z });
		const p = pose(move, landed + LAUNCH.tada / 2, place);
		expect(p.arming).toEqual([1, 1]);
		expect(p.arms[0]).toBeGreaterThan(2.4);
		expect(p.tip).toBe(0);
		expect(stuntMood(move, landed - 0.1)).toBe('wow');
		expect(stuntMood(move, landed + 0.1)).toBe('grin');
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

	it('lasts no longer than the time it’s given, quickened to fit and never slowed', () => {
		for (const move of EVERY) {
			for (const within of [1.2, 2.5, 3.5]) {
				expect(stuntLength(move) / paceWithin(move, within)).toBeLessThanOrEqual(within + 1e-9);
			}
			expect(paceWithin(move, Number.POSITIVE_INFINITY)).toBe(1);
			expect(paceWithin(move, 100)).toBe(1);
		}
		// Each fits in a moment grown on the strip and held its longest, the way it plays there.
		for (const move of EVERY) expect(stuntLength(move)).toBeLessThanOrEqual(3.5);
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
		expect(sounds({ stunt: 'launched', to: 'fountain' })).toEqual(['whoosh', 'splash', 'thud']);
		expect(sounds({ stunt: 'launched', to: 'rim' })).toEqual(['whoosh', 'thud', 'thud']);
		expect(sounds({ stunt: 'dizzy' })).toEqual(['boing']);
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
			const landed = LAUNCH.wind + LAUNCH.fly;
			const hops = stuntLength(move) - LAUNCH.settle - LAUNCH.back;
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
