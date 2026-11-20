import { afterEach, describe, expect, it } from 'vitest';
import { readWebGL } from './probe.ts';

const PLAZA_HOST = '[data-plaza]';

interface FakeObject {
	frustumCulled: boolean;
	/** Whether it's in the camera's sight, where three.js draws it even when it culls it. */
	readonly inSight: boolean;
	/** Whether three.js draws it at all. */
	visible: boolean;
}

const page = globalThis as unknown as { perfProbe?: unknown };

/**
 * A plaza drawing `objects`, and `stunts`, what its stunts draw, its renderer counting a geometry for
 * each one the first time it draws it, as three.js does: those shown, in sight or not culled.
 * `fails` makes its draw throw.
 */
function plazaOf(
	objects: FakeObject[],
	{ fails = false, inPlaza = true, stunts = [] as FakeObject[] } = {},
) {
	const memory = { geometries: 0, textures: 0 };
	const drawn = new Set<FakeObject>();
	const all = [...objects, ...stunts];
	const renderer = {
		isWebGLRenderer: true,
		domElement: { closest: (selector: string) => (inPlaza && selector === PLAZA_HOST ? {} : null) },
		info: { memory, programs: [] },
		render: () => {
			if (fails) throw new Error('lost');
			for (const object of all) {
				if (!object.visible || (object.frustumCulled && !object.inSight)) continue;
				if (!drawn.has(object)) memory.geometries++;
				drawn.add(object);
			}
		},
		getContext: () => ({ isContextLost: () => false }),
		initTexture: () => {},
	};
	const scene = {
		traverse: (callback: (object: FakeObject) => void) => all.forEach(callback),
		getObjectByName: (name: string) =>
			name === 'stunts'
				? { traverse: (callback: (object: FakeObject) => void) => stunts.forEach(callback) }
				: undefined,
	};
	page.perfProbe = {
		renderers: [new WeakRef(renderer)],
		plazaScene: scene,
		plazaCamera: {},
	};
	return renderer;
}

afterEach(() => {
	delete page.perfProbe;
});

describe('readWebGL', () => {
	it('counts every object in the plaza, in sight or not', () => {
		const objects = [
			{ frustumCulled: true, inSight: true, visible: true },
			{ frustumCulled: true, inSight: false, visible: true },
			{ frustumCulled: false, inSight: false, visible: true },
		];
		const renderer = plazaOf(objects);
		renderer.render();
		expect(renderer.info.memory.geometries).toBe(2);
		expect(readWebGL(PLAZA_HOST)?.geometries).toBe(3);
	});

	it('leaves each object culled as it was', () => {
		const objects = [
			{ frustumCulled: true, inSight: false, visible: true },
			{ frustumCulled: false, inSight: false, visible: true },
		];
		plazaOf(objects);
		readWebGL(PLAZA_HOST);
		expect(objects.map(({ frustumCulled }) => frustumCulled)).toEqual([true, false]);
	});

	it('leaves each object culled as it was when the draw fails', () => {
		const objects = [{ frustumCulled: true, inSight: false, visible: true }];
		plazaOf(objects, { fails: true });
		expect(() => readWebGL(PLAZA_HOST)).toThrow('lost');
		expect(objects[0]?.frustumCulled).toBe(true);
	});

	it('counts what the stunts draw, hidden until one plays, and nothing else the plaza hides', () => {
		const objects = [
			{ frustumCulled: false, inSight: true, visible: true },
			{ frustumCulled: false, inSight: true, visible: false },
		];
		const stunts = [
			{ frustumCulled: false, inSight: true, visible: false },
			{ frustumCulled: false, inSight: true, visible: false },
		];
		const renderer = plazaOf(objects, { stunts });
		renderer.render();
		expect(renderer.info.memory.geometries).toBe(1);
		expect(readWebGL(PLAZA_HOST)?.geometries).toBe(3);
		// A stunt playing later adds nothing to the count.
		for (const object of stunts) object.visible = true;
		renderer.render();
		expect(readWebGL(PLAZA_HOST)?.geometries).toBe(3);
	});

	it('leaves what the stunts draw hidden as it was, even when the draw fails', () => {
		const stunts = [
			{ frustumCulled: false, inSight: true, visible: false },
			{ frustumCulled: false, inSight: true, visible: true },
		];
		plazaOf([], { stunts });
		readWebGL(PLAZA_HOST);
		expect(stunts.map(({ visible }) => visible)).toEqual([false, true]);
		plazaOf([], { stunts, fails: true });
		expect(() => readWebGL(PLAZA_HOST)).toThrow('lost');
		expect(stunts.map(({ visible }) => visible)).toEqual([false, true]);
	});

	it('draws nothing, and is null, without a plaza', () => {
		const objects = [{ frustumCulled: true, inSight: false, visible: true }];
		const renderer = plazaOf(objects, { inPlaza: false });
		expect(readWebGL(PLAZA_HOST)).toBeNull();
		expect(renderer.info.memory.geometries).toBe(0);
	});
});
