// What Discord launched the Activity for: the Daily Trivia for its custom id alone, the word
// `undefined` a launch without one carries and any other id being nothing; and the custom id taken
// out of the page's address, keeping the rest.
import { describe, expect, it } from 'vitest';
import { DAILY_CUSTOM_ID, dropLaunchFromAddress, launchIntentIn, type LaunchPage } from './launch';

/** Discord's query for an Activity, with `custom_id` as `customId` says, or without it for none. */
function query(customId?: string): URLSearchParams {
	const params = new URLSearchParams({ frame_id: 'frame', instance_id: 'instance' });
	if (customId !== undefined) params.set('custom_id', customId);
	params.set('platform', 'desktop');
	return params;
}

/** A page at `address`, which records each address the history is told to show. */
function fakePage(address: string, refuse = false) {
	const url = new URL(address, 'https://123.discordsays.com');
	const shown: string[] = [];
	const page: LaunchPage = {
		location: {
			get pathname() {
				return url.pathname;
			},
			get search() {
				return url.search;
			},
			get hash() {
				return url.hash;
			},
		},
		history: {
			state: { kept: true },
			replaceState(state: unknown, _unused: string, next?: string | URL | null) {
				if (refuse) throw new DOMException('Too many calls', 'SecurityError');
				expect(state).toEqual({ kept: true });
				const target = new URL(String(next), url);
				url.pathname = target.pathname;
				url.search = target.search;
				url.hash = target.hash;
				shown.push(`${url.pathname}${url.search}${url.hash}`);
			},
		},
	};
	return { page, shown };
}

describe('launchIntentIn', () => {
	it('reads the Daily Trivia’s message’s custom id as the Daily Trivia', () => {
		expect(DAILY_CUSTOM_ID).toBe('daily');
		expect(launchIntentIn(query('daily'))).toBe('daily');
	});

	it('reads nothing from a launch without one, which carries the word "undefined"', () => {
		expect(launchIntentIn(query('undefined'))).toBeUndefined();
	});

	it('reads nothing from a query without one', () => {
		expect(launchIntentIn(query())).toBeUndefined();
		expect(launchIntentIn(new URLSearchParams())).toBeUndefined();
	});

	it('reads nothing from any other custom id', () => {
		for (const other of ['', 'Daily', 'DAILY', ' daily', 'daily ', 'daily=1', 'play', 'null']) {
			expect(launchIntentIn(query(other))).toBeUndefined();
		}
	});
});

describe('dropLaunchFromAddress', () => {
	it('takes it out in place, keeping the rest of the address', () => {
		const { page, shown } = fakePage(
			'/?frame_id=frame&instance_id=instance&custom_id=daily&platform=desktop#top',
		);
		dropLaunchFromAddress(page);
		expect(shown).toEqual(['/?frame_id=frame&instance_id=instance&platform=desktop#top']);
		const alone = fakePage('/?custom_id=daily');
		dropLaunchFromAddress(alone.page);
		expect(alone.shown).toEqual(['/']);
	});

	it('leaves an address without it alone', () => {
		const { page, shown } = fakePage('/?frame_id=frame&instance_id=instance');
		dropLaunchFromAddress(page);
		expect(shown).toEqual([]);
	});

	it('goes on where the browser refuses it', () => {
		const { page } = fakePage('/?custom_id=daily', true);
		expect(() => dropLaunchFromAddress(page)).not.toThrow();
	});
});
