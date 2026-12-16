import { describe, expect, it } from 'vitest';
import { FROM_PARAM, linkSource } from './linkSource';
import { readLoginReturn } from './loginReturn';
import { roomLink } from './roomLink';

describe('roomLink', () => {
	it('links to the site’s page with the room’s code, the preview’s language and the invite', () => {
		expect(roomLink('https://partydita.com', 'ABCD', 'es')).toBe(
			'https://partydita.com/?room=ABCD&lang=es&from=invite',
		);
	});

	it('keeps only the origin, whatever path comes with it', () => {
		expect(roomLink('https://dev.partydita.com/somewhere/?x=1&from=bio#top', 'WXYZ', 'en')).toBe(
			'https://dev.partydita.com/?room=WXYZ&lang=en&from=invite',
		);
	});

	it('escapes a code with characters a query can’t hold', () => {
		expect(roomLink('http://localhost:5173', 'A&B C', 'en')).toBe(
			'http://localhost:5173/?room=A%26B+C&lang=en&from=invite',
		);
	});

	it('is read back as the room to go on to, as the page opened from it reads its query', () => {
		const link = new URL(roomLink('https://partydita.com', 'ABCD', 'en'));
		expect(readLoginReturn(link.search)).toEqual({ room: 'ABCD' });
	});

	it('is read back as an invite, as the source of the link that brought whoever opens it', () => {
		const link = new URL(roomLink('https://partydita.com', 'ABCD', 'en'));
		expect(linkSource(link.searchParams.get(FROM_PARAM))).toBe('invite');
	});
});
