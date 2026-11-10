import { translator } from '@partydita/core';
import { describe, expect, it } from 'vitest';
import { sayStreamers } from './liveDoor';

describe('sayStreamers', () => {
	const en = { t: translator('en') };
	const es = { t: translator('es') };

	it('says who streams, one or several, joined as a sentence lists them', () => {
		expect(sayStreamers(en, ['Luna'])).toBe('Luna is streaming');
		expect(sayStreamers(en, ['Luna', 'Sol'])).toBe('Luna and Sol are streaming');
		expect(sayStreamers(en, ['Luna', 'Sol', 'Caro'])).toBe('Luna, Sol and Caro are streaming');
	});

	it('says one and several apart, where the language tells them apart', () => {
		expect(sayStreamers(es, ['Luna'])).toBe(es.t('door.streamingOne', { names: 'Luna' }));
		expect(sayStreamers(es, ['Luna', 'Sol', 'Caro'])).toBe(
			es.t('door.streamingMany', { names: `Luna, Sol ${es.t('door.and')} Caro` }),
		);
	});

	it('names them as the room gives them, in its order', () => {
		expect(sayStreamers(en, ['Sol', 'Luna'])).toBe('Sol and Luna are streaming');
	});
});
