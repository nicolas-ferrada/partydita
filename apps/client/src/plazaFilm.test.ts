import { describe, expect, it } from 'vitest';
import { plazaFilmIn } from './plazaFilm';

describe('plazaFilmIn', () => {
	it('reads the film the address asks for', () => {
		expect(plazaFilmIn('?plazaFilm=1')).toBe(true);
		expect(plazaFilmIn('?room=PERF&plazaStunts=pie&plazaFilm=1')).toBe(true);
	});

	it('films nothing where the address asks for none', () => {
		expect(plazaFilmIn('')).toBe(false);
		expect(plazaFilmIn('?room=PERF')).toBe(false);
		expect(plazaFilmIn('?plazaFilm=0')).toBe(false);
		expect(plazaFilmIn('?plazaFilm')).toBe(false);
	});
});
