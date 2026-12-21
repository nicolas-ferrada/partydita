// An ad's or a social profile's link opens the entry with "Play" alone; every other link, and
// none, opens it as before.
import { describe, expect, it } from 'vitest';
import { fromSocialLink } from './socialArrival';

describe('fromSocialLink', () => {
	it('is an ad’s or a social profile’s link, by its source', () => {
		for (const source of ['ad-ig', 'ad-tiktok', 'ad-yt', 'bio-ig', 'bio-tiktok', 'bio-yt']) {
			expect(fromSocialLink(source)).toBe(true);
		}
	});

	it('is no other link, and none', () => {
		for (const source of [
			undefined,
			'invite',
			'discord-server',
			'streamer',
			'bio',
			'draw-demo',
			'radio',
			'my-ad-ig',
		]) {
			expect(fromSocialLink(source)).toBe(false);
		}
	});
});
