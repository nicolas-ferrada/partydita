import { describe, expect, it } from 'vitest';
import { keysNamed } from './texts.ts';

describe('keysNamed', () => {
	const keys = ['profile.edit', 'profile.title', 'daily.play', 'kit.rules'];

	it('finds each key the code names as a whole string, in any quotes the build writes', () => {
		const code = 'e.t(`profile.edit`);n("daily.play");const r={a:\'kit.rules\'}';
		expect(keysNamed(code, keys)).toEqual(['profile.edit', 'daily.play', 'kit.rules']);
	});

	it('finds none the code doesn’t name, nor one inside a longer string', () => {
		const code = 'e.t(`profile.editor`);n("my.daily.play");const s=`profile.title.short`';
		expect(keysNamed(code, keys)).toEqual([]);
		expect(keysNamed('', keys)).toEqual([]);
	});
});
