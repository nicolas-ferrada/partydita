import { describe, expect, it } from 'vitest';
import { en } from '../texts/en';
import { es } from '../texts/es';
import { pt } from '../texts/pt';
import { name } from './index';

describe('Dilemma’s name', () => {
	it('is the production client’s own, in each language', () => {
		expect(name).toEqual({ en: 'Tough Call', es: '¿Qué prefieres?', pt: 'Você prefere?' });
	});

	it('asks the production client’s own question over the options, in each language', () => {
		expect(en.question).toBe('Which one?');
		expect(es.question).toBe('¿Qué prefieres?');
		expect(pt.question).toBe('Você prefere?');
	});
});
