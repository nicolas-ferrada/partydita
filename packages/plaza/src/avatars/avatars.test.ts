import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createMaterials } from '../kit/materials';
import type { Point } from '../nav/grid';
import { createPlazaGrid } from '../nav/walkable';
import { createOutline } from '../outline';
import { createRandom } from '../random';
import type { Ticker } from '../sceneKit';
import { buildAvatars, LOCAL_PLAYER, PLAYER_START, type Avatars } from './avatars';
import { designFor } from './character';
import { MOUTHS, mouthOf, PLAYER, walkerDesigns, type Design } from './design';
import { GESTURE_SECONDS, gestureMood } from './gestures';
import { PARTS } from './parts';
import { createWalkerStroll, walkerSeed } from './walkerStroll';

/** The body's instanced mesh: the first part of all. */
const bodyOf = (parent: THREE.Object3D): THREE.InstancedMesh | undefined => {
	let body: THREE.InstancedMesh | undefined;
	parent.traverse((o) => {
		if (!body && o instanceof THREE.InstancedMesh) body = o;
	});
	return body;
};

/** The matrix of the `i`th body drawn. */
const matrixOf = (parent: THREE.Object3D, i: number): THREE.Matrix4 => {
	const m = new THREE.Matrix4();
	bodyOf(parent)?.getMatrixAt(i, m);
	return m;
};

/** A moment on the clock every screen shares, in milliseconds. */
const NOW = Date.UTC(2026, 11, 14, 12);

/**
 * Builds the avatars with `walkers`, as a plaza built at `start` on the clock every screen shares,
 * which moves on with each frame `run` draws, 30 a second, the walkers waiting while `wait` says.
 */
function build(
	walkers: number,
	reducedMotion: boolean,
	parent = new THREE.Group(),
	start = NOW,
	wait?: () => boolean,
) {
	const tickers: Ticker[] = [];
	const kit = {
		materials: createMaterials(),
		outline: createOutline(),
		onFrame: (ticker: Ticker) => tickers.push(ticker),
		reducedMotion,
	};
	const clock = { now: start };
	const avatars = buildAvatars(kit, parent, walkers, () => clock.now, [], wait);
	let time = 0;
	const frame = (): void => {
		time += 1 / 30;
		clock.now += 1000 / 30;
		for (const tick of tickers) tick(1 / 30, time);
	};
	const run = (seconds: number): void => {
		for (let t = 0; t < seconds; t += 1 / 30) frame();
	};
	return { avatars, tickers, run, frame, clock };
}

/** Where each walker of `avatars` stands, by its place in the cast. */
function walkersOf(avatars: Avatars, cast: readonly Design[]): Map<number, Point> {
	const places = new Map<number, Point>();
	for (const a of avatars.crowd.avatars)
		if (a.wanders) places.set(cast.indexOf(a.design), { x: a.x, z: a.z });
	return places;
}

describe('buildAvatars', () => {
	it('puts the local player first, in its default design, on free ground', () => {
		const { avatars } = build(0, false);
		const player = avatars.crowd.avatars[LOCAL_PLAYER];
		expect(avatars.crowd.avatars).toHaveLength(1);
		expect(player?.design).toBe(PLAYER);
		expect(createPlazaGrid().isFree(PLAYER_START.x, PLAYER_START.z)).toBe(true);
	});

	it('adds the walkers asked for, each on free ground', () => {
		const { avatars } = build(30, false);
		const grid = createPlazaGrid();
		expect(avatars.crowd.avatars).toHaveLength(31);
		for (const a of avatars.crowd.avatars) expect(grid.isFree(a.x, a.z)).toBe(true);
	});

	it('lets the walkers stroll, and keeps them in place with reduced motion', () => {
		const moving = build(30, false);
		const still = build(30, true);
		const start = (b: typeof moving) => b.avatars.crowd.avatars.map((a) => [a.x, a.z]);
		const before = start(moving);
		moving.run(15);
		expect(start(moving)).not.toEqual(before);
		// Once any that stood too close to another has stepped aside, in under 2 s, nobody moves.
		still.run(60);
		const stillBefore = start(still);
		still.run(15);
		expect(start(still)).toEqual(stillBefore);
		// The player still moves when told to, whatever the motion preference.
		expect(still.tickers.length).toBeGreaterThan(0);
	});

	it('picks the far set for the overview of a phone, and the near set close up', () => {
		const { avatars } = build(0, false);
		const camera = new THREE.PerspectiveCamera(70, 390 / 844);
		camera.position.set(PLAYER_START.x, 20, 25);
		avatars.frame(camera, 844);
		expect(avatars.detail).toBe('far');
		camera.position.set(PLAYER_START.x, 1.5, PLAYER_START.z + 3);
		camera.fov = 30;
		avatars.frame(camera, 270);
		expect(avatars.detail).toBe('near');
	});

	it("draws the room's members after the player and before the walkers, the first as allowed", () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(5, false, parent);
		const member = avatars.join(designFor('ana'), 6, -1);
		avatars.appear(member);
		run(1);
		avatars.drawAtMost(2);
		expect(avatars.drawn(LOCAL_PLAYER)).toBe(true);
		expect(avatars.drawn(member)).toBe(true);
		const walkers = avatars.crowd.avatars.filter((a) => a.wanders);
		// One gave way to the member.
		expect(walkers).toHaveLength(4);
		for (const w of walkers) expect(avatars.drawn(w.id)).toBe(false);
		// The second body drawn is the member's.
		const at = new THREE.Vector3().setFromMatrixPosition(matrixOf(parent, 1));
		expect(at.x).toBeCloseTo(6, 1);
		expect(at.z).toBeCloseTo(-1, 1);
	});

	it('grows a member in as they appear and shrinks them away as they leave, with no jump', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, false, parent);
		const member = avatars.join(designFor('ana'), 6, -1);
		avatars.appear(member);
		const sizes: number[] = [];
		const size = new THREE.Vector3();
		const measure = (seconds: number): void => {
			for (let t = 0; t < seconds; t += 1 / 30) {
				run(1 / 30);
				if (avatars.crowd.find(member)) sizes.push(size.setFromMatrixScale(matrixOf(parent, 1)).x);
			}
		};
		measure(1);
		const full = sizes.at(-1) ?? 0;
		expect(sizes[0]).toBeLessThan(full / 2);
		avatars.leave(member);
		expect(avatars.drawn(member)).toBe(false);
		measure(1);
		expect(avatars.crowd.find(member)).toBeUndefined();
		for (let i = 1; i < sizes.length; i++)
			expect(Math.abs((sizes[i] ?? 0) - (sizes[i - 1] ?? 0))).toBeLessThan(full * 0.5);
	});

	it('shows and takes members out at once when the player asked for less motion', () => {
		const { avatars, run } = build(0, true);
		const member = avatars.join(designFor('ana'), 6, -1);
		avatars.appear(member);
		avatars.leave(member);
		run(1 / 30);
		expect(avatars.crowd.find(member)).toBeUndefined();
	});

	it('sets a member aside where they stand, with no jump, and grows them back', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, false, parent);
		const member = avatars.join(designFor('ana'), 6, -1);
		avatars.appear(member);
		run(1);
		const size = new THREE.Vector3();
		const sizeNow = (): number => size.setFromMatrixScale(matrixOf(parent, 1)).x;
		const full = sizeNow();
		const sizes: number[] = [];
		const measure = (seconds: number): void => {
			for (let t = 0; t < seconds; t += 1 / 30) {
				run(1 / 30);
				sizes.push(sizeNow());
			}
		};
		avatars.setAside(member, true);
		expect(avatars.drawn(member)).toBe(false);
		measure(0.2);
		// Shrinking, and once all the way aside, drawn no more: not even as a dot of its ink line.
		expect(sizeNow()).toBeLessThan(full * 0.3);
		expect(bodyOf(parent)?.count).toBe(2);
		measure(0.8);
		expect(bodyOf(parent)?.count).toBe(1);
		// Still there, where it stood.
		expect(avatars.crowd.find(member)?.x).toBeCloseTo(6, 1);
		avatars.setAside(member, false);
		expect(avatars.drawn(member)).toBe(true);
		expect(bodyOf(parent)?.count).toBe(2);
		sizes.length = 0;
		measure(1);
		// As big as it was, but for how it breathes.
		expect(sizeNow()).toBeGreaterThan(full * 0.95);
		for (let i = 1; i < sizes.length; i++)
			expect(Math.abs((sizes[i] ?? 0) - (sizes[i - 1] ?? 0))).toBeLessThan(full * 0.5);
	});

	it('counts the next one as drawn once one set aside makes room under the limit', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(5, true, parent);
		const member = avatars.join(designFor('ana'), 6, -1);
		avatars.appear(member);
		run(1 / 30);
		avatars.drawAtMost(2);
		const first = avatars.crowd.avatars.find((a) => a.wanders);
		expect(first).toBeDefined();
		expect(avatars.drawn(first?.id ?? -1)).toBe(false);
		avatars.setAside(member, true);
		run(1 / 30);
		// The meshes draw the player and the first walker now: its name shows with its body.
		expect(bodyOf(parent)?.count).toBe(2);
		expect(avatars.drawn(member)).toBe(false);
		expect(avatars.drawn(first?.id ?? -1)).toBe(true);
	});

	it('sets aside and brings back at once with less motion, and never the player', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, true, parent);
		const member = avatars.join(designFor('ana'), 6, -1);
		avatars.appear(member);
		run(1 / 30);
		const size = new THREE.Vector3();
		const full = size.setFromMatrixScale(matrixOf(parent, 1)).x;
		avatars.setAside(member, true);
		expect(bodyOf(parent)?.count).toBe(1);
		avatars.setAside(member, false);
		expect(bodyOf(parent)?.count).toBe(2);
		run(1 / 30);
		expect(size.setFromMatrixScale(matrixOf(parent, 1)).x).toBeGreaterThan(full * 0.95);
		avatars.setAside(LOCAL_PLAYER, true);
		run(1 / 30);
		expect(avatars.drawn(LOCAL_PLAYER)).toBe(true);
		expect(bodyOf(parent)?.count).toBe(2);
		expect(size.setFromMatrixScale(matrixOf(parent, 0)).x).toBeGreaterThan(full * 0.9);
	});

	it('dims a member who is away, and brings them back', () => {
		const parent = new THREE.Group();
		const { avatars } = build(0, false, parent);
		const member = avatars.join(designFor('ana'), 6, -1);
		const body = bodyOf(parent);
		const color = new THREE.Color();
		avatars.dim(member, true);
		expect(body?.getColorAt(1, color).r).toBeLessThan(0.5);
		expect(body?.getColorAt(0, color).r).toBe(1);
		avatars.dim(member, false);
		expect(body?.getColorAt(1, color).r).toBe(1);
	});

	it('redresses an avatar where it is: its colors and what it wears change, and nothing moves', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, false, parent);
		const member = avatars.join(designFor('ana'), 6, -1);
		avatars.appear(member);
		run(1);
		const before = matrixOf(parent, 1);
		const wearers = (key: string): number => {
			const holder = parent.children[0]?.children[PARTS.findIndex((p) => p.key === key)];
			const mesh = holder?.children[0];
			return mesh instanceof THREE.InstancedMesh ? mesh.count : -1;
		};
		const hatted = { ...designFor('ana'), color: '#3A86FF', accessory: 'tophat' } as const;
		const tophats = wearers('tophat');
		avatars.redress(member, hatted);
		expect(wearers('tophat')).toBe(tophats + 1);
		const body = bodyOf(parent)?.geometry.getAttribute('iCol0');
		const blue = new THREE.Color('#3A86FF');
		expect(body?.getX(1)).toBeCloseTo(blue.r);
		expect(body?.getZ(1)).toBeCloseTo(blue.b);
		expect(matrixOf(parent, 1).equals(before)).toBe(true);
		expect(avatars.drawn(member)).toBe(true);
		// The player too, the first avatar.
		avatars.redress(LOCAL_PLAYER, hatted);
		expect(wearers('tophat')).toBe(tophats + 2);
	});

	it('hides what an avatar wears on its head while a stunt covers it, and gives it back after', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, false, parent);
		const member = avatars.join({ ...designFor('ana'), accessory: 'tophat' }, 6, -1);
		avatars.appear(member);
		run(1);
		const wearers = (): number => {
			const holder = parent.children[0]?.children[PARTS.findIndex((p) => p.key === 'tophat')];
			const mesh = holder?.children[0];
			return mesh instanceof THREE.InstancedMesh ? mesh.count : -1;
		};
		const worn = wearers();
		const covering = { mood: null, sooty: false, bare: true, pose: () => {} };
		avatars.overlay(member, covering);
		expect(wearers()).toBe(worn - 1);
		avatars.overlay(member, { ...covering, bare: false });
		expect(wearers()).toBe(worn);
		avatars.overlay(member, covering);
		avatars.overlay(member, null);
		expect(wearers()).toBe(worn);
	});

	it('gives avatars a mood for a moment, their face alone, and their own back after', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, false, parent);
		const ana = designFor('ana');
		const member = avatars.join(ana, 6, -1);
		avatars.appear(member);
		run(1);
		const before = matrixOf(parent, 1);
		const mouths = (): number[] => {
			const holder = parent.children[0]?.children[PARTS.findIndex((p) => p.key === 'mouth')];
			const mesh = holder?.children[0];
			if (!(mesh instanceof THREE.InstancedMesh)) return [];
			return Array.from(mesh.geometry.getAttribute('iVariant').array, Number).slice(0, 2);
		};
		const own = [MOUTHS.indexOf(mouthOf(PLAYER.mood)), MOUTHS.indexOf(mouthOf(ana.mood))];
		expect(mouths()).toEqual(own);
		avatars.feel([LOCAL_PLAYER, member], 'wow');
		expect(mouths()).toEqual([MOUTHS.indexOf('o'), MOUTHS.indexOf('o')]);
		expect(matrixOf(parent, 1).equals(before)).toBe(true);
		// A new look keeps the mood, until it's given back.
		avatars.redress(member, { ...ana, color: '#3A86FF' });
		expect(mouths()[1]).toBe(MOUTHS.indexOf('o'));
		avatars.feel([LOCAL_PLAYER, member], null);
		expect(mouths()).toEqual(own);
	});

	it('plays a gesture for a moment, with its face, then the avatar’s own pose and face back', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, false, parent);
		const ana = designFor('ana');
		const member = avatars.join(ana, 6, -1);
		avatars.appear(member);
		run(1);
		const before = matrixOf(parent, 1);
		const mouth = (): number => {
			const holder = parent.children[0]?.children[PARTS.findIndex((p) => p.key === 'mouth')];
			const mesh = holder?.children[0];
			if (!(mesh instanceof THREE.InstancedMesh)) return -1;
			return Number(mesh.geometry.getAttribute('iVariant').array[1]);
		};
		avatars.gesture(member, 'cheer');
		expect(mouth()).toBe(MOUTHS.indexOf(mouthOf(gestureMood('cheer'))));
		// It jumps for joy.
		const lifted = Array.from({ length: 30 }, () => {
			run(1 / 30);
			return matrixOf(parent, 1).elements[13] ?? 0;
		});
		expect(Math.max(...lifted)).toBeGreaterThan((before.elements[13] ?? 0) + 0.05);
		// A mood it's given shows over the gesture's.
		avatars.feel([member], 'sus');
		expect(mouth()).toBe(MOUTHS.indexOf(mouthOf('sus')));
		avatars.feel([member], null);
		run(GESTURE_SECONDS);
		expect(mouth()).toBe(MOUTHS.indexOf(mouthOf(ana.mood)));
		expect(matrixOf(parent, 1).elements[13]).toBeCloseTo(before.elements[13] ?? 0);
	});

	it('draws a stunt over an avatar, its face over a mood it was given, and itself again after', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, false, parent);
		const ana = designFor('ana');
		const member = avatars.join(ana, 6, -1);
		avatars.appear(member);
		run(1);
		const before = matrixOf(parent, 1);
		const holder = (key: string) =>
			parent.children[0]?.children[PARTS.findIndex((p) => p.key === key)];
		const mouth = (): number => {
			const mesh = holder('mouth')?.children[0];
			if (!(mesh instanceof THREE.InstancedMesh)) return -1;
			return Number(mesh.geometry.getAttribute('iVariant').array[1]);
		};
		const skin = (): number => {
			const mesh = holder('body')?.children[0];
			const color = new THREE.Color();
			if (mesh instanceof THREE.InstancedMesh) mesh.getColorAt(1, color);
			return color.r;
		};
		avatars.feel([member], 'happy');
		avatars.overlay(member, {
			mood: 'wow',
			sooty: true,
			bare: false,
			pose: (pose) => {
				pose.y += 1;
			},
		});
		expect(mouth()).toBe(MOUTHS.indexOf(mouthOf('wow')));
		expect(skin()).toBeLessThan(0.2);
		run(1 / 30);
		expect(matrixOf(parent, 1).elements[13]).toBeCloseTo((before.elements[13] ?? 0) + 1, 5);
		expect(avatars.poseOf(member)?.y).toBeCloseTo((before.elements[13] ?? 0) + 1, 5);
		avatars.overlay(member, null);
		expect(mouth()).toBe(MOUTHS.indexOf(mouthOf('happy')));
		expect(skin()).toBe(1);
		run(1 / 30);
		expect(matrixOf(parent, 1).elements[13]).toBeCloseTo(before.elements[13] ?? 0, 5);
		expect(avatars.poseOf(99)).toBeUndefined();
	});

	it('ends every gesture under way at once, its own face back, as the plaza stops', () => {
		const parent = new THREE.Group();
		const { avatars, run } = build(0, false, parent);
		const ana = designFor('ana');
		const member = avatars.join(ana, 6, -1);
		avatars.appear(member);
		run(1);
		const mouth = (): number => {
			const holder = parent.children[0]?.children[PARTS.findIndex((p) => p.key === 'mouth')];
			const mesh = holder?.children[0];
			if (!(mesh instanceof THREE.InstancedMesh)) return -1;
			return Number(mesh.geometry.getAttribute('iVariant').array[1]);
		};
		avatars.gesture(member, 'cheer');
		run(0.1);
		expect(mouth()).toBe(MOUTHS.indexOf(mouthOf(gestureMood('cheer'))));
		avatars.endGestures();
		expect(mouth()).toBe(MOUTHS.indexOf(mouthOf(ana.mood)));
	});

	it('always draws the local player, however few avatars it may draw', () => {
		const parent = new THREE.Group();
		const { avatars } = build(30, false, parent);
		const body = (): number => {
			let count = 0;
			parent.traverse((o) => {
				if (count === 0 && o instanceof THREE.InstancedMesh) count = o.count;
			});
			return count;
		};
		expect(body()).toBe(31);
		avatars.drawAtMost(12);
		expect(body()).toBe(12);
		avatars.drawAtMost(0);
		expect(body()).toBe(1);
		avatars.drawAtMost(Number.POSITIVE_INFINITY);
		expect(body()).toBe(31);
	});

	describe('the walkers giving way', () => {
		/** The cast as the plaza dresses its walkers, the spare included. */
		const cast = walkerDesigns(7, createRandom(0));
		/** The places in the cast of the walkers strolling, not those leaving. */
		const strolling = (avatars: Avatars): number[] =>
			avatars.crowd.avatars
				.filter((a) => a.wanders && avatars.drawn(a.id))
				.map((a) => cast.indexOf(a.design))
				.sort((a, b) => a - b);

		it('has one give way to each member who joins, the last first, and come back as they leave', () => {
			const { avatars, run } = build(6, false);
			expect(strolling(avatars)).toEqual([0, 1, 2, 3, 4, 5]);
			const members = ['ana', 'bea', 'caro'].map((id) => avatars.join(designFor(id), 6, -1));
			expect(strolling(avatars)).toEqual([0, 1, 2]);
			run(1);
			// Gone from the crowd, so that nobody walks around them.
			expect(avatars.crowd.avatars.filter((a) => a.wanders)).toHaveLength(3);
			avatars.leave(members[0] ?? -1);
			expect(strolling(avatars)).toEqual([0, 1, 2, 3]);
			const more = ['dani', 'eli', 'fer', 'gabi'].map((id) => avatars.join(designFor(id), 6, -1));
			run(1);
			// Seven members besides the player: none is left.
			expect(strolling(avatars)).toEqual([]);
			expect(avatars.crowd.avatars.filter((a) => a.wanders)).toHaveLength(0);
			for (const id of [...members.slice(1), ...more]) avatars.leave(id);
			run(1);
			expect(strolling(avatars)).toEqual([0, 1, 2, 3, 4, 5]);
		});

		it('shrinks one away where it is, and grows one in where its stroll has it as it comes back', () => {
			const parent = new THREE.Group();
			const { avatars, run, clock } = build(1, false, parent);
			const walker = avatars.crowd.avatars.find((a) => a.wanders);
			if (!walker) throw new Error('No walker');
			run(1);
			const size = new THREE.Vector3();
			const sizeOf = (drawn: number): number => size.setFromMatrixScale(matrixOf(parent, drawn)).x;
			const full = sizeOf(1);
			const member = avatars.join(designFor('ana'), 6, -1);
			avatars.appear(member);
			expect(avatars.drawn(walker.id)).toBe(false);
			run(1 / 30);
			expect(avatars.crowd.find(walker.id)).toBeDefined();
			run(1);
			expect(avatars.crowd.find(walker.id)).toBeUndefined();
			avatars.leave(member);
			const back = avatars.crowd.avatars.find((a) => a.wanders);
			expect(back?.design).toBe(walker.design);
			const stroll = createWalkerStroll(walkerSeed(0), createPlazaGrid().strolling);
			expect(back).toMatchObject(stroll.where(clock.now).at);
			expect(createPlazaGrid().isFree(back?.x ?? NaN, back?.z ?? NaN)).toBe(true);
			// Drawn after the player and the member leaving, small as it comes.
			run(1 / 30);
			expect(sizeOf(2)).toBeLessThan(full / 2);
			run(1);
			expect(sizeOf(1)).toBeGreaterThan(full * 0.9);
		});

		it('comes and goes at once when the player asked for less motion', () => {
			const { avatars, run } = build(6, true);
			const member = avatars.join(designFor('ana'), 6, -1);
			run(1 / 30);
			expect(avatars.crowd.avatars.filter((a) => a.wanders)).toHaveLength(5);
			avatars.leave(member);
			expect(avatars.crowd.avatars.filter((a) => a.wanders)).toHaveLength(6);
		});

		it('never strolls one in the look of the player or a member, the next taking its place', () => {
			const { avatars } = build(6, false);
			const [first, , third] = cast;
			if (!first || !third) throw new Error('No cast');
			// The player dressed as the first, with another mood and gaze: the spare comes in.
			avatars.redress(LOCAL_PLAYER, { ...first, mood: 'sus', look: 1 });
			expect(strolling(avatars)).toEqual([1, 2, 3, 4, 5, 6]);
			// A member as the third: one gives way to them, and the third is skipped.
			const member = avatars.join({ ...third, mood: 'grin' }, 6, -1);
			expect(strolling(avatars)).toEqual([1, 3, 4, 5, 6]);
			// The member changes their look: the third comes back.
			avatars.redress(member, designFor('ana'));
			expect(strolling(avatars)).toEqual([1, 2, 3, 4, 5]);
			// And the first, as the player changes theirs.
			avatars.redress(LOCAL_PLAYER, PLAYER);
			expect(strolling(avatars)).toEqual([0, 1, 2, 3, 4]);
		});

		it('has none give way to a bot, nor skips one in its look, while a person still takes one', () => {
			const { avatars, run } = build(6, false);
			const [, second] = cast;
			if (!second) throw new Error('No cast');
			// Three bots, one dressed as the second walker.
			const bots = [
				avatars.join(designFor('@bot:1'), 6, -1, true),
				avatars.join({ ...second, mood: 'grin' }, 6, -1, true),
				avatars.join(designFor('@bot:3'), 6, -1, true),
			];
			expect(strolling(avatars)).toEqual([0, 1, 2, 3, 4, 5]);
			const ana = avatars.join(designFor('ana'), 6, -1);
			expect(strolling(avatars)).toEqual([0, 1, 2, 3, 4]);
			for (const bot of bots) avatars.leave(bot);
			run(1);
			expect(strolling(avatars)).toEqual([0, 1, 2, 3, 4]);
			avatars.leave(ana);
			expect(strolling(avatars)).toEqual([0, 1, 2, 3, 4, 5]);
		});
	});

	describe('the walkers waiting for the room', () => {
		const cast = walkerDesigns(7, createRandom(0));
		const wandering = (avatars: Avatars) => avatars.crowd.avatars.filter((a) => a.wanders);

		it('come once the wait is over, as many as the members leave, where a plaza that never waited has them', () => {
			const parent = new THREE.Group();
			let onItsWay = true;
			const waited = build(6, false, parent, NOW, () => onItsWay);
			const plain = build(6, false);
			const lockstep = (seconds: number): void => {
				for (let t = 0; t < seconds; t += 1 / 30) {
					waited.frame();
					plain.frame();
				}
			};
			lockstep(1);
			expect(wandering(waited.avatars)).toHaveLength(0);
			// The room comes, with a person and a bot, and the wait goes on until the next frame.
			waited.avatars.join(designFor('ana'), 6, -1);
			waited.avatars.join(designFor('@bot:1'), 6, -1, true);
			lockstep(1);
			expect(wandering(waited.avatars)).toHaveLength(0);
			onItsWay = false;
			expect(wandering(waited.avatars)).toHaveLength(0);
			lockstep(1 / 30);
			expect(walkersOf(waited.avatars, cast).size).toBe(5);
			// Drawn after the player and the two members, small as they come, and whole soon after.
			const size = new THREE.Vector3();
			const sizeOf = (drawn: number): number => size.setFromMatrixScale(matrixOf(parent, drawn)).x;
			const full = sizeOf(LOCAL_PLAYER);
			expect(sizeOf(3)).toBeLessThan(full / 2);
			lockstep(1);
			expect(sizeOf(3)).toBeGreaterThan(full * 0.9);
			// Each where it would have been had they never waited: a walker steps aside only for one
			// earlier in the cast, so the sixth, gone, moves none of the five.
			for (let frame = 0; frame < 30 * 30; frame++) {
				lockstep(1 / 30);
				const there = walkersOf(plain.avatars, cast);
				for (const [place, at] of walkersOf(waited.avatars, cast)) {
					const other = there.get(place) ?? { x: NaN, z: NaN };
					expect(Math.hypot(at.x - other.x, at.z - other.z)).toBeLessThan(1e-9);
				}
			}
		});

		it('come at once with less motion, and with no wait asked for, with the plaza', () => {
			const parent = new THREE.Group();
			let onItsWay = true;
			const { avatars, frame } = build(6, true, parent, NOW, () => onItsWay);
			frame();
			expect(wandering(avatars)).toHaveLength(0);
			onItsWay = false;
			frame();
			expect(wandering(avatars)).toHaveLength(6);
			const size = new THREE.Vector3();
			const sizeOf = (drawn: number): number => size.setFromMatrixScale(matrixOf(parent, drawn)).x;
			expect(sizeOf(1)).toBeGreaterThan(sizeOf(LOCAL_PLAYER) * 0.9);
			expect(wandering(build(6, false, new THREE.Group(), NOW, () => false).avatars)).toHaveLength(
				6,
			);
		});

		it('never wait again once they came', () => {
			let onItsWay = false;
			const { avatars, run } = build(6, false, new THREE.Group(), NOW, () => onItsWay);
			onItsWay = true;
			run(1);
			expect(wandering(avatars)).toHaveLength(6);
			avatars.join(designFor('ana'), 6, -1);
			run(1);
			expect(wandering(avatars)).toHaveLength(5);
		});
	});
});

describe("the walkers' strolls", () => {
	/** The cast as the plaza dresses six walkers, the spare included. */
	const cast = walkerDesigns(7, createRandom(0));
	const strollOf = (place: number) =>
		createWalkerStroll(walkerSeed(place), createPlazaGrid().strolling);
	/** How far apart two plazas draw each walker, at most. */
	const furthest = (a: Avatars, b: Avatars): number => {
		const there = walkersOf(b, cast);
		let most = 0;
		for (const [place, at] of walkersOf(a, cast)) {
			const other = there.get(place);
			if (!other) return Infinity;
			most = Math.max(most, Math.hypot(at.x - other.x, at.z - other.z));
		}
		return most;
	};

	it('draws each walker in the same place on two screens, one built 40 s after the other', () => {
		const early = build(6, false);
		early.run(40);
		const late = build(6, false, new THREE.Group(), early.clock.now);
		expect(walkersOf(late.avatars, cast).size).toBe(6);
		// Once a walker standing aside for another has eased there, every frame, for two minutes.
		for (let frame = 0; frame < 30; frame++) {
			early.frame();
			late.frame();
		}
		for (let frame = 0; frame < 30 * 120; frame++) {
			early.frame();
			late.frame();
			expect(furthest(early.avatars, late.avatars)).toBeLessThan(1e-9);
		}
	});

	it('places a walker mid-walk on a screen that comes then where the screen there has it', () => {
		// A moment the first walker is a few seconds into a walk.
		const stroll = strollOf(0);
		let middle = NOW + 30_000;
		let walking = 0;
		for (; walking < 30; middle += 100) walking = stroll.where(middle).way ? walking + 1 : 0;
		const early = build(6, false);
		while (early.clock.now < middle - 1000 / 30) early.frame();
		const late = build(6, false, new THREE.Group(), early.clock.now);
		const first = (avatars: Avatars): Point | undefined => walkersOf(avatars, cast).get(0);
		// Where it's built, the walker is already where the stroll has it.
		expect(first(late.avatars)).toEqual(stroll.where(early.clock.now).at);
		early.frame();
		late.frame();
		const there = stroll.where(early.clock.now);
		expect(there.way).not.toBeNull();
		expect(first(early.avatars)).toEqual(there.at);
		expect(first(late.avatars)).toEqual(there.at);
	});

	it('goes its own way whatever the player does, passing through them', () => {
		const still = build(6, false);
		const busy = build(6, false);
		for (let second = 0; second < 90; second++) {
			// The busy screen's player walks to wherever a walker is.
			const walkers = busy.avatars.crowd.avatars.filter((a) => a.wanders);
			const target = walkers[second % walkers.length];
			if (target) busy.avatars.crowd.walkTo(LOCAL_PLAYER, target.x, target.z);
			for (let frame = 0; frame < 30; frame++) {
				still.frame();
				busy.frame();
			}
			expect(furthest(still.avatars, busy.avatars)).toBeLessThan(1e-9);
		}
	});

	it('grows a walker in where its stroll has it once its clock jumps, rather than slide there', () => {
		const parent = new THREE.Group();
		const { avatars, run, frame, clock } = build(1, false, parent);
		run(1);
		const size = new THREE.Vector3();
		const sizeOf = (): number => size.setFromMatrixScale(matrixOf(parent, 1)).x;
		const full = sizeOf();
		// As the clock it strolls on becomes the room's, five minutes on from the device's.
		clock.now += 5 * 60_000;
		frame();
		const walker = avatars.crowd.avatars.find((a) => a.wanders);
		const there = strollOf(0).where(clock.now).at;
		// Standing, to the centimetre, as anyone who stands still does.
		expect(Math.hypot((walker?.x ?? 0) - there.x, (walker?.z ?? 0) - there.z)).toBeLessThan(0.01);
		expect(sizeOf()).toBeLessThan(full / 2);
		run(1);
		expect(sizeOf()).toBeGreaterThan(full * 0.9);
	});

	it('stands each walker where its stroll had it as it came, with less motion', () => {
		const { avatars, run } = build(6, true);
		const came = walkersOf(avatars, cast);
		for (const [place, at] of came) expect(at).toEqual(strollOf(place).where(NOW).at);
		run(60);
		// Standing, to the centimetre, as anyone who stands still does.
		for (const [place, at] of walkersOf(avatars, cast)) {
			const was = came.get(place) ?? { x: NaN, z: NaN };
			expect(Math.hypot(at.x - was.x, at.z - was.z)).toBeLessThan(0.01);
		}
	});
});
