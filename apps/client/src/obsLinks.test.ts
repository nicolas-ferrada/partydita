import { describe, expect, it } from 'vitest';
import { obsLinker } from './obsLinks';

// Discord's proxy, where the page runs inside the Activity, serves nothing outside it.
const PROXY = 'https://123.discordsays.com';
const KEY = 'stream-screen-test-key';

describe('obsLinker', () => {
	it('links to the stream page at the site’s public origin, not the page’s own', () => {
		const link = obsLinker('https://dev.partydita.com', PROXY);
		expect(link(KEY, 'es')).toBe(
			`https://dev.partydita.com/?layer-name=Partydita#obs=${KEY}&lang=es`,
		);
	});

	it('keeps only the origin of the site’s setting', () => {
		const link = obsLinker('https://partydita.com/somewhere/', PROXY);
		expect(link(KEY, 'en')).toBe(`https://partydita.com/?layer-name=Partydita#obs=${KEY}&lang=en`);
	});

	it('links at the page’s own origin where the build has no valid site origin', () => {
		for (const site of [undefined, '', 'not a url']) {
			const link = obsLinker(site, 'http://localhost:5173');
			expect(link(KEY, 'en')).toBe(
				`http://localhost:5173/?layer-name=Partydita#obs=${KEY}&lang=en`,
			);
		}
	});
});
