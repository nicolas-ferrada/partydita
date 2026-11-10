import { describe, expect, it } from 'vitest';
import { obsLink } from './obsLink';

const KEY = 'stream-screen-test-key';

describe('obsLink', () => {
	it('links to the site’s page with OBS’s source name, and the key and language after the #', () => {
		expect(obsLink('https://partydita.com', KEY, 'es')).toBe(
			`https://partydita.com/?layer-name=Partydita#obs=${KEY}&lang=es`,
		);
	});

	it('keeps only the origin it’s given, whatever path comes with it', () => {
		expect(obsLink('https://dev.partydita.com/somewhere/?room=ABCD#top', KEY, 'en')).toBe(
			`https://dev.partydita.com/?layer-name=Partydita#obs=${KEY}&lang=en`,
		);
	});

	it('keeps the key out of the query, which a request would carry', () => {
		const link = new URL(obsLink('https://partydita.com', KEY, 'es'));
		expect(link.search).not.toContain(KEY);
	});
});
