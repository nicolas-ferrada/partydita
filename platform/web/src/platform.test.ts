import { describe, expect, it } from 'vitest';
import { createWebPlatform } from './platform';

describe('the web platform', () => {
	it('signs a player with no session in on the entry', () => {
		expect(createWebPlatform().identity).toMatchObject({
			available: true,
			entry: { available: true },
			signIn: { available: false },
		});
	});

	it('leaves links to open in a new tab by themselves', () => {
		expect(createWebPlatform().externalLinks).toEqual({ available: false });
	});
});
