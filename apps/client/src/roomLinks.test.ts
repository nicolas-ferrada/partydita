import { describe, expect, it } from 'vitest';
import { roomLinker } from './roomLinks';

// Discord's proxy, where the page runs inside the Activity, serves nothing outside it.
const PROXY = 'https://123.discordsays.com';

describe('roomLinker', () => {
	it('links to the room at the site’s public origin, not the page’s own', () => {
		const link = roomLinker('https://dev.partydita.com', PROXY);
		expect(link('ABCD', 'es')).toBe('https://dev.partydita.com/?room=ABCD&lang=es');
	});

	it('keeps only the origin of the site’s setting', () => {
		const link = roomLinker('https://partydita.com/somewhere/', PROXY);
		expect(link('ABCD', 'en')).toBe('https://partydita.com/?room=ABCD&lang=en');
	});

	it('links at the page’s own origin where the build has no valid site origin', () => {
		for (const site of [undefined, '', 'not a url']) {
			const link = roomLinker(site, 'http://localhost:5173');
			expect(link('WXYZ', 'en')).toBe('http://localhost:5173/?room=WXYZ&lang=en');
		}
	});
});
