import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createMaterials } from '../kit/materials';
import { createPlazaGrid } from '../nav/walkable';
import { createOutline } from '../outline';
import type { Ticker } from '../sceneKit';
import { buildAvatars, LOCAL_PLAYER, PLAYER_START } from './avatars';
import { PLAYER } from './design';

function build(walkers: number, reducedMotion: boolean, parent = new THREE.Group()) {
	const tickers: Ticker[] = [];
	const kit = {
		materials: createMaterials(),
		outline: createOutline(),
		onFrame: (ticker: Ticker) => tickers.push(ticker),
		reducedMotion,
	};
	const avatars = buildAvatars(kit, parent, walkers);
	let time = 0;
	const run = (seconds: number): void => {
		for (let t = 0; t < seconds; t += 1 / 30) {
			time += 1 / 30;
			for (const tick of tickers) tick(1 / 30, time);
		}
	};
	return { avatars, tickers, run };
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
		const stillBefore = start(still);
		moving.run(15);
		still.run(15);
		expect(start(moving)).not.toEqual(before);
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
});
