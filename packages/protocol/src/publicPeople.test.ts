import { describe, expect, it } from 'vitest';
import { ProtocolError } from './parse';
import { getPublicPeople, parsePublicPeople } from './publicPeople';

describe('getPublicPeople', () => {
	it('asks with the session, as the other ways into a room do', () => {
		expect(getPublicPeople()).toMatchObject({
			method: 'GET',
			path: '/api/public-rooms',
			session: 'required',
			errors: [],
		});
	});
});

describe('parsePublicPeople', () => {
	it('reads how many play in each language, and leaves out what it doesn’t know', () => {
		expect(parsePublicPeople({ people: { es: 12, en: 0, pt: 3, fr: 1 }, at: 5 })).toEqual({
			people: { es: 12, en: 0, pt: 3 },
		});
	});

	it('leaves a language the server doesn’t offer out, rather than count nobody in it', () => {
		const { people } = parsePublicPeople({ people: { es: 12, en: 0 } });
		expect(people).toEqual({ es: 12, en: 0 });
		expect(people).not.toHaveProperty('pt');
	});

	it('refuses a count that isn’t one, or no counts at all', () => {
		for (const people of [
			{ es: '12', en: 0 },
			{ es: 1.5, en: 0 },
			{ es: -1, en: 0 },
			{ es: null, en: 0 },
			[],
			null,
		]) {
			expect(() => parsePublicPeople({ people })).toThrow(ProtocolError);
		}
		expect(() => parsePublicPeople({})).toThrow(ProtocolError);
		expect(() => parsePublicPeople(null)).toThrow(ProtocolError);
	});
});
