import { describe, expect, it } from 'vitest';
import { AVATAR_PRESETS, avatarPhotoPath, readAvatarKey } from './avatars';

describe('readAvatarKey', () => {
	it('draws the initial for null', () => {
		expect(readAvatarKey(null)).toEqual({ kind: 'initial' });
	});

	it('draws each preset', () => {
		for (const preset of AVATAR_PRESETS) {
			expect(readAvatarKey(`p:${preset}`)).toEqual({ kind: 'preset', preset });
		}
	});

	it('draws a photo by its version', () => {
		expect(readAvatarKey('u:1k9xq3zf')).toEqual({ kind: 'photo', version: '1k9xq3zf' });
	});

	it('draws a 3D character’s portrait by its character’s key', () => {
		expect(readAvatarKey('c:pink.bow.white')).toEqual({
			kind: 'character',
			key: 'pink.bow.white',
			character: { body: 'pink', accessory: 'bow', accent: 'white' },
		});
		expect(readAvatarKey('c:teal.none.dark')).toEqual({
			kind: 'character',
			key: 'teal.none.dark',
			character: { body: 'teal', accessory: 'none', accent: 'dark' },
		});
	});

	it('draws the initial for a character it doesn’t know, or one off the shape', () => {
		const unknown = [
			'c:',
			'c:pink',
			'c:pink.bow',
			'c:pink.bow.gold',
			'c:purple.bow.white',
			'c:pink.bow.white.extra',
			'C:pink.bow.white',
			'c:Pink.bow.white',
			'pink.bow.white',
		];
		for (const key of unknown) expect(readAvatarKey(key)).toEqual({ kind: 'initial' });
	});

	it('draws the initial for a preset it doesn’t know, or a key off the shape', () => {
		const unknown = [
			'p:dragon',
			'x:paw',
			'p:',
			'u:',
			'P:paw',
			'u:ABC',
			'p:paw ',
			`u:${'a'.repeat(33)}`,
		];
		for (const key of unknown) expect(readAvatarKey(key)).toEqual({ kind: 'initial' });
	});
});

describe('avatarPhotoPath', () => {
	it('names the player and the photo’s version', () => {
		expect(avatarPhotoPath('5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11', '1k9xq3zf')).toBe(
			'/api/avatars/5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11?v=1k9xq3zf',
		);
		expect(avatarPhotoPath('../me', 'a&b')).toBe('/api/avatars/..%2Fme?v=a%26b');
	});
});
