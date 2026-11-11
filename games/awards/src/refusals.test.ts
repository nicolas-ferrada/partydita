import { isLate } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { kit } from './fixtures';
import { QUIET_CODES, refusalOf, sayRefusal } from './refusals';

describe('a refusal', () => {
	it('says those every game says alike in game-kit’s words, the awards having none of their own', () => {
		expect(sayRefusal(kit, refusalOf('not_in_game'))).toBe(kit('kit.refused.notInGame'));
		expect(sayRefusal(kit, refusalOf('not_host'))).toBe(kit('kit.refused.notHost'));
		expect(sayRefusal(kit, refusalOf('rate_limited'))).toBe(kit('kit.refused.rateLimited'));
		expect(sayRefusal(kit, refusalOf('spectator'))).toBe(kit('kit.refused.watching'));
		expect(sayRefusal(kit, refusalOf('no_game'))).toBe(kit('kit.refused.noGame'));
	});

	it('keeps quiet, as the production client does, where the ceremony moved on or the winners aren’t out yet', () => {
		expect(QUIET_CODES).toEqual(['too_soon']);
		for (const code of ['too_late', 'wrong_phase']) expect(isLate(code), code).toBe(true);
	});

	it('says any other went wrong, with its code, as the production client does', () => {
		for (const code of ['unknown_action', 'not_member', 'constructor', 'a_newer_code'])
			expect(sayRefusal(kit, refusalOf(code)), code).toBe(kit('kit.refused.unexpected', { code }));
	});
});
