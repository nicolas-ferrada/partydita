import { describe, expect, it } from 'vitest';
import { readLoginReturn } from './loginReturn';
import { roomLink } from './roomLink';

describe('roomLink', () => {
	it('links to the site’s page with the room’s code and the preview’s language', () => {
		expect(roomLink('https://partydita.com', 'ABCD', 'es')).toBe(
			'https://partydita.com/?room=ABCD&lang=es',
		);
	});

	it('keeps only the origin, whatever path comes with it', () => {
		expect(roomLink('https://dev.partydita.com/somewhere/?x=1#top', 'WXYZ', 'en')).toBe(
			'https://dev.partydita.com/?room=WXYZ&lang=en',
		);
	});

	it('escapes a code with characters a query can’t hold', () => {
		expect(roomLink('http://localhost:5173', 'A&B C', 'en')).toBe(
			'http://localhost:5173/?room=A%26B+C&lang=en',
		);
	});

	it('is read back as the room to go on to, as the page opened from it reads its query', () => {
		const link = new URL(roomLink('https://partydita.com', 'ABCD', 'en'));
		expect(readLoginReturn(link.search)).toEqual({ room: 'ABCD' });
	});
});
