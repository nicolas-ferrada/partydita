// An animation that keeps its end state (`both`, `forwards`) leaves a `transform` on the element,
// and a transformed ancestor becomes the containing block of its `position: fixed` descendants,
// which would dock a field over the phone's keyboard by the phase's box and not by the screen.
// Only the start state is held (`backwards`).
/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('the pieces that animate in', () => {
	it('keep no transform once they are in', () => {
		const dir = new URL('.', import.meta.url);
		const keeping = readdirSync(dir)
			.filter((name) => name.endsWith('.svelte'))
			.filter((name) =>
				/^\s*animation:[^;]*\b(both|forwards)\b/m.test(readFileSync(new URL(name, dir), 'utf8')),
			);
		expect(keeping).toEqual([]);
	});
});
