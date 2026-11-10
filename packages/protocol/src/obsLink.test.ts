import { describe, expect, it } from 'vitest';
import { obsLink, readObsLink } from './obsLink';

const KEY = 'stream-screen-test-key';

/** An address, as a page's `location` or a URL holds it. */
const address = (href: string) => new URL(href);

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
		const link = address(obsLink('https://partydita.com', KEY, 'es'));
		expect(link.search).not.toContain(KEY);
	});

	it('is read back as its key and language', () => {
		expect(readObsLink(address(obsLink('https://partydita.com', KEY, 'en')))).toEqual({
			key: KEY,
			lang: 'en',
		});
	});
});

describe('readObsLink', () => {
	it('reads the key and the language from the query too', () => {
		expect(readObsLink(address(`https://partydita.com/?obs=${KEY}&lang=es`))).toEqual({
			key: KEY,
			lang: 'es',
		});
	});

	it('takes the hash over the query when both have them', () => {
		const other = 'Q'.repeat(22);
		expect(
			readObsLink(address(`https://partydita.com/?obs=${other}&lang=en#obs=${KEY}&lang=es`)),
		).toEqual({ key: KEY, lang: 'es' });
	});

	it('takes each from wherever it is', () => {
		expect(readObsLink(address(`https://partydita.com/?lang=en#obs=${KEY}`))).toEqual({
			key: KEY,
			lang: 'en',
		});
	});

	it('reads a key with no language', () => {
		expect(readObsLink(address(`https://partydita.com/#obs=${KEY}`))).toEqual({ key: KEY });
	});

	it('reads no key where there is none', () => {
		for (const href of [
			'https://partydita.com/',
			'https://partydita.com/?room=ABCD&lang=es',
			'https://partydita.com/?layer-name=Partydita#lang=es',
			'https://partydita.com/?layer-name=Partydita#obs=&lang=es',
		]) {
			expect(readObsLink(address(href))).toBeUndefined();
		}
	});

	it('reads a key off its shape as none', () => {
		for (const key of [
			KEY.slice(1),
			`${KEY}x`,
			`${KEY.slice(1)}+`,
			`${KEY.slice(1)}/`,
			`${KEY.slice(1)}=`,
			' '.repeat(22),
		]) {
			const href = `https://partydita.com/#${new URLSearchParams({ obs: key }).toString()}`;
			expect(readObsLink(address(href))).toBeUndefined();
		}
	});

	it('reads the hash’s key off its shape as none, whatever the query has', () => {
		expect(readObsLink(address(`https://partydita.com/?obs=${KEY}#obs=short`))).toBeUndefined();
	});

	it('reads a page’s location as it is', () => {
		expect(readObsLink({ search: '?layer-name=Partydita', hash: `#obs=${KEY}&lang=es` })).toEqual({
			key: KEY,
			lang: 'es',
		});
	});
});
