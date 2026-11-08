import { describe, expect, it } from 'vitest';
import { roomInAddress, showRoomInAddress, startWithRoom, type AddressPage } from './roomAddress';

describe('startWithRoom', () => {
	it("comes back to the player's room from a provider's sign-in", () => {
		expect(startWithRoom({}, 'QX7P')).toEqual({ room: 'QX7P' });
	});

	it('keeps what else the start asks for, as linking from the account screen', () => {
		expect(startWithRoom({ intent: 'link', open: 'account' }, 'QX7P')).toEqual({
			intent: 'link',
			open: 'account',
			room: 'QX7P',
		});
	});

	it('leaves a start alone with no room, or one that names its own', () => {
		const start = { open: 'account' } as const;
		expect(startWithRoom(start, undefined)).toBe(start);
		expect(startWithRoom({ room: 'ABCD' }, 'QX7P')).toEqual({ room: 'ABCD' });
	});
});

/** A page at `address`, which records each address the history is told to show. */
function fakePage(address: string, refuse = false) {
	const url = new URL(address, 'https://partydita.com');
	const shown: string[] = [];
	const page: AddressPage = {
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

describe('roomInAddress', () => {
	it('reads the room a link carries, in capitals', () => {
		expect(roomInAddress('?room=kmrt&lang=es')).toBe('KMRT');
		expect(roomInAddress('room=KMRT')).toBe('KMRT');
	});

	it('ignores an address with no room, or with anything that isn’t a code', () => {
		for (const search of ['', '?lang=es', '?room=', '?room=KM', '?room=KMRT5', '?room=%3Cb%3E']) {
			expect(roomInAddress(search)).toBeUndefined();
		}
	});
});

describe('showRoomInAddress', () => {
	it('puts the room’s code in the address, keeping the rest of it', () => {
		const { page, shown } = fakePage('/?frame_id=f&instance_id=i#top');
		showRoomInAddress(page, 'KMRT');
		expect(shown).toEqual(['/?frame_id=f&instance_id=i&room=KMRT#top']);
	});

	it('replaces another room’s code', () => {
		const { page, shown } = fakePage('/?room=abcd&lang=es');
		showRoomInAddress(page, 'KMRT');
		expect(shown).toEqual(['/?room=KMRT&lang=es']);
	});

	it('takes the room out, and the query with it when nothing else is left', () => {
		const withMore = fakePage('/?room=KMRT&lang=es');
		showRoomInAddress(withMore.page, undefined);
		expect(withMore.shown).toEqual(['/?lang=es']);
		const alone = fakePage('/?room=KMRT');
		showRoomInAddress(alone.page, undefined);
		expect(alone.shown).toEqual(['/']);
	});

	it('leaves an address that already says so alone', () => {
		const { page, shown } = fakePage('/?room=KMRT');
		showRoomInAddress(page, 'KMRT');
		const none = fakePage('/?lang=es');
		showRoomInAddress(none.page, undefined);
		expect([...shown, ...none.shown]).toEqual([]);
	});

	it('throws nothing when the browser refuses to change it', () => {
		const { page } = fakePage('/', true);
		expect(() => showRoomInAddress(page, 'KMRT')).not.toThrow();
	});
});
