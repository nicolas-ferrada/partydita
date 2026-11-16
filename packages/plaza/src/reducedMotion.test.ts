import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createMaterials } from './kit/materials';
import { createSharedTextures } from './kit/sharedTextures';
import { createOutline } from './outline';
import { buildBalloons } from './props/balloons';
import { buildFountain } from './props/fountain';
import { buildStageSign } from './props/stageSign';
import { createRetess } from './retess';
import type { SceneKit, Ticker } from './sceneKit';
import { buildFireworks } from './seasons/pieces/fireworks';
import { buildLights } from './seasons/pieces/lights';
import { buildTree } from './seasons/pieces/tree';
import { buildSky } from './world/sky';

/**
 * Takes any drawing call or setting and draws nothing: the props draw their textures on a 2D canvas
 * when built, and the tests run without a DOM.
 */
const anything: unknown = new Proxy(() => anything, {
	get: () => anything,
	apply: () => anything,
	set: () => true,
});
const fakeDocument = {
	createElement: () => ({ width: 0, height: 0, getContext: () => anything }),
};

/** A kit for one plaza, and the tickers its builders registered. */
function kitFor(reducedMotion: boolean): { kit: SceneKit; tickers: Ticker[] } {
	const tickers: Ticker[] = [];
	const kit: SceneKit = {
		materials: createMaterials(),
		textures: createSharedTextures(),
		outline: createOutline(),
		retess: createRetess(),
		onFrame: (ticker) => tickers.push(ticker),
		reducedMotion,
	};
	return { kit, tickers };
}

/** What moves only for show, each built on its own into a fresh group. */
const DECORATIONS: Record<string, (kit: SceneKit) => void> = {
	"the stage sign's chasing bulbs": (kit) => buildStageSign(kit, new THREE.Group()),
	'the balloons': (kit) => buildBalloons(kit, new THREE.Group()),
	"the fountain's ripples and droplets": (kit) => buildFountain(kit, new THREE.Group()),
	"the sky's twinkle": (kit) => buildSky(kit),
	"the season's lights over the houses": (kit) =>
		buildLights(kit, new THREE.Group(), 'houses', ['#ff0000']),
	"the season's tree's lights": (kit) =>
		buildTree(kit, new THREE.Group(), { x: 0, z: 0 }, ['#ffffff']),
	"the season's fireworks": (kit) => buildFireworks(kit, new THREE.Group(), ['#ffffff']),
};

describe('reduced motion', () => {
	beforeAll(() => {
		vi.stubGlobal('document', fakeDocument);
	});
	afterAll(() => {
		vi.unstubAllGlobals();
	});

	for (const [name, build] of Object.entries(DECORATIONS)) {
		it(`keeps ${name} still: no ticker`, () => {
			const { kit, tickers } = kitFor(true);
			build(kit);
			expect(tickers).toHaveLength(0);
		});

		it(`moves ${name} otherwise`, () => {
			const { kit, tickers } = kitFor(false);
			build(kit);
			expect(tickers.length).toBeGreaterThan(0);
		});
	}
});
