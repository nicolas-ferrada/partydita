import { describe, expect, it } from 'vitest';
import type { SceneKit } from '../sceneKit';
import { perKit } from './perKit';

const kit = () => ({}) as SceneKit;

describe('perKit', () => {
	it('makes its value once for each kit, and again for the next', () => {
		let made = 0;
		const drawing = perKit(() => ({ made: ++made }));
		const first = kit();
		expect(drawing(first)).toBe(drawing(first));
		expect(drawing(kit())).not.toBe(drawing(first));
		expect(made).toBe(2);
	});
});
