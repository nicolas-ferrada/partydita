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
 * A plaza drawing `objects`, its renderer counting a geometry for each one the first time it draws
 * it, as three.js does: those shown, in sight or not culled. `fails` makes its draw throw.
 */
function plazaOf(objects: FakeObject[], { fails = false, inPlaza = true } = {}) {
	const memory = { geometries: 0, textures: 0 };
	const drawn = new Set<FakeObject>();
	const renderer = {
		isWebGLRenderer: true,
		domElement: { closest: (selector: string) => (inPlaza && selector === PLAZA_HOST ? {} : null) },
		info: { memory, programs: [] },
		render: () => {
			if (fails) throw new Error('lost');
			for (const object of objects) {
				if (!object.visible || (object.frustumCulled && !object.inSight)) continue;
				if (!drawn.has(object)) memory.geometries++;
				drawn.add(object);
			}
		},
		getContext: () => ({ isContextLost: () => false }),
		initTexture: () => {},
	};
	const scene = {
		traverse: (callback: (object: FakeObject) => void) => objects.forEach(callback),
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

	it('counts what the plaza hides too, as what a stunt draws besides is until one plays', () => {
		const objects = [
			{ frustumCulled: false, inSight: true, visible: true },
			{ frustumCulled: false, inSight: true, visible: false },
			{ frustumCulled: true, inSight: false, visible: false },
		];
		const renderer = plazaOf(objects);
		renderer.render();
		expect(renderer.info.memory.geometries).toBe(1);
		expect(readWebGL(PLAZA_HOST)?.geometries).toBe(3);
		// Shown later, it adds nothing to the count.
		for (const object of objects) object.visible = true;
		renderer.render();
		expect(readWebGL(PLAZA_HOST)?.geometries).toBe(3);
	});

	it('leaves each object hidden as it was, even when the draw fails', () => {
		const objects = [
			{ frustumCulled: true, inSight: false, visible: false },
			{ frustumCulled: true, inSight: false, visible: true },
		];
		plazaOf(objects);
		readWebGL(PLAZA_HOST);
		expect(objects.map(({ visible }) => visible)).toEqual([false, true]);
		plazaOf(objects, { fails: true });
		expect(() => readWebGL(PLAZA_HOST)).toThrow('lost');
		expect(objects.map(({ visible }) => visible)).toEqual([false, true]);
	});

	it('draws nothing, and is null, without a plaza', () => {
		const objects = [{ frustumCulled: true, inSight: false, visible: true }];
		const renderer = plazaOf(objects, { inPlaza: false });
		expect(readWebGL(PLAZA_HOST)).toBeNull();
		expect(renderer.info.memory.geometries).toBe(0);
	});
});
