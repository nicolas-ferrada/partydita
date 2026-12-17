import { describe, expect, it } from 'vitest';
import { arrivalFrom, FROM_PARAM, LINK_SOURCE_MAX_LENGTH, linkSource } from './linkSource';

describe('linkSource', () => {
	it('keeps a source of lowercase letters, digits and dashes as it is', () => {
		expect(linkSource('ad-tiktok')).toBe('ad-tiktok');
		expect(linkSource('bio')).toBe('bio');
		expect(linkSource('streamer-2')).toBe('streamer-2');
	});

	it('writes it in lowercase, and drops anything else', () => {
		expect(linkSource('AD-TikTok')).toBe('ad-tiktok');
		expect(linkSource(' ad_ig ')).toBe('adig');
		expect(linkSource('discord server')).toBe('discordserver');
		expect(linkSource('<script>alert(1)</script>')).toBe('scriptalert1script');
		expect(linkSource('ñandú-🎉')).toBe('and-');
		expect(linkSource('a&from=b')).toBe('afromb');
	});

	it('cuts it to its most characters, once cleaned', () => {
		const long = 'x'.repeat(LINK_SOURCE_MAX_LENGTH + 10);
		expect(linkSource(long)).toBe('x'.repeat(LINK_SOURCE_MAX_LENGTH));
		expect(linkSource(`${'_'.repeat(40)}bio`)).toBe('bio');
		expect(LINK_SOURCE_MAX_LENGTH).toBe(32);
	});

	it('is none without a source, or where nothing is left of it', () => {
		expect(linkSource(null)).toBeUndefined();
		expect(linkSource(undefined)).toBeUndefined();
		expect(linkSource('')).toBeUndefined();
		expect(linkSource('  ')).toBeUndefined();
		expect(linkSource('¿?')).toBeUndefined();
	});

	it('is read from a page’s query by its parameter', () => {
		const query = new URLSearchParams('?room=ABCD&from=Ad-IG');
		expect(linkSource(query.get(FROM_PARAM))).toBe('ad-ig');
		expect(linkSource(new URLSearchParams('?room=ABCD').get(FROM_PARAM))).toBeUndefined();
	});
});

describe('arrivalFrom', () => {
	it('says where the player plays, and the link’s source only where there is one', () => {
		expect(arrivalFrom('android', 'ad-yt')).toEqual({ platform: 'android', from: 'ad-yt' });
		const none = arrivalFrom('web', undefined);
		expect(none).toEqual({ platform: 'web' });
		expect('from' in none).toBe(false);
	});
});
