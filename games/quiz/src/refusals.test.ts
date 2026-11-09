import { isStale } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from './fixtures';
import { QUIET_CODES, refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

describe('refusalOf', () => {
	it('says a question’s own refusals in the game’s words', () => {
		expect(sayRefusal(t, kit, refusalOf('too_early'))).toBe(en['refused.tooEarly']);
		expect(sayRefusal(t, kit, refusalOf('spectator'))).toBe(en['refused.watching']);
		expect(sayRefusal(translatorOf(es), kit, refusalOf('too_early'))).toBe(es['refused.tooEarly']);
	});

	it('says those every game says alike in game-kit’s words', () => {
		expect(sayRefusal(t, kit, refusalOf('not_in_game'))).toBe(kit('kit.refused.notInGame'));
		expect(sayRefusal(t, kit, refusalOf('not_host'))).toBe(kit('kit.refused.notHost'));
		expect(sayRefusal(t, kit, refusalOf('rate_limited'))).toBe(kit('kit.refused.rateLimited'));
		expect(sayRefusal(t, kit, refusalOf('no_game'))).toBe(kit('kit.refused.noGame'));
	});

	it('says any other went wrong, with its code, as the production client does', () => {
		for (const code of ['bad_choice', 'bad_report', 'unknown_action', 'a_newer_code']) {
			expect(sayRefusal(t, kit, refusalOf(code)), code).toBe(
				kit('kit.refused.unexpected', { code }),
			);
		}
	});
});

describe('the quiet refusals', () => {
	it('are a late answer, a phase that moved on, and a question already answered', () => {
		expect([...QUIET_CODES].sort()).toEqual(['already_answered', 'too_late', 'wrong_phase']);
	});

	it('leave out those that came too late, which every game keeps quiet', () => {
		for (const code of ['stale', 'stale_action']) {
			expect(isStale(code), code).toBe(true);
			expect(QUIET_CODES as readonly string[], code).not.toContain(code);
		}
	});
});
