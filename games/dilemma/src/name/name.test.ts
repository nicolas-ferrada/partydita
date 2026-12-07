import { describe, expect, it } from 'vitest';
import { en } from '../texts/en';
import { es } from '../texts/es';
import { name } from './index';

describe('Dilemma’s name', () => {
	it('is the production client’s own, in each language', () => {
		expect(name).toEqual({ en: 'Tough Call', es: '¿Qué prefieres?', pt: 'Tough Call' });
	});

	it('asks the production client’s own question over the options, in each language', () => {
		expect(en.question).toBe('Which one?');
		expect(es.question).toBe('¿Qué prefieres?');
	});
});
