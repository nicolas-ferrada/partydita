import { UNAVAILABLE, type Platform } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { pageOpener } from './siteLinks';

/** External links that record each URL they open. */
function recording() {
	const opened: string[] = [];
	const links: Platform['externalLinks'] = { available: true, open: (url) => opened.push(url) };
	return { links, opened };
}

describe('pageOpener', () => {
	it('opens a page outside the app at the site’s public origin', () => {
		const { links, opened } = recording();
		const open = pageOpener(links, 'https://dev.partydita.com');
		open?.('/terms?lang=es');
		open?.('/privacy?lang=en');
		expect(opened).toEqual([
			'https://dev.partydita.com/terms?lang=es',
			'https://dev.partydita.com/privacy?lang=en',
		]);
	});

	it('keeps only the origin of the site’s setting', () => {
		const { links, opened } = recording();
		pageOpener(links, 'https://partydita.com/somewhere/')?.('/terms?lang=en');
		expect(opened).toEqual(['https://partydita.com/terms?lang=en']);
	});

	it('leaves plain links where they open by themselves', () => {
		expect(pageOpener(UNAVAILABLE, 'https://partydita.com')).toBeUndefined();
	});

	it('leaves plain links where the build has no valid site origin', () => {
		for (const site of [undefined, '', 'not a url']) {
			expect(pageOpener(recording().links, site)).toBeUndefined();
		}
	});
});
