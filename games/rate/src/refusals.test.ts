import type { ActionOutcome } from '@partydita/game-kit';
import {
	END_GAME_ERROR_CODES,
	RATE_BUT,
	RATE_GUESS_ERROR_CODES,
	RATE_HOST_ERROR_CODES,
	RATE_IDEA_ERROR_CODES,
	RATE_READY_ERROR_CODES,
	RATE_WRITE_ERROR_CODES,
	rateWriteBut,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createRateAsks } from './asks';
import { kit, translatorOf } from './fixtures';
import { refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

/** The codes that say only that an action came too late, or in another phase. */
const LATE = ['stale', 'stale_action', 'too_late', 'wrong_phase'];

describe('a refusal', () => {
	it('says each code the game’s actions may be refused with, but a late one, in its own words', () => {
		const codes = [
			...new Set([
				...RATE_WRITE_ERROR_CODES,
				...RATE_IDEA_ERROR_CODES,
				...RATE_GUESS_ERROR_CODES,
				...RATE_READY_ERROR_CODES,
				...RATE_HOST_ERROR_CODES,
				...END_GAME_ERROR_CODES,
				'spectator',
				'rate_limited',
			]),
		].filter((code) => !LATE.includes(code) && code !== 'bad_rating');
		for (const code of codes) expect(refusalOf(code).kind, code).not.toBe('unexpected');
		const said = codes.map((code) => sayRefusal(t, kit, refusalOf(code)));
		expect(new Set(said).size).toBe(codes.length);
	});

	it('says the game’s own in the production client’s words, and the two it never said in its voice', () => {
		for (const texts of [en, es]) {
			const say = (code: string) => sayRefusal(translatorOf(texts), kit, refusalOf(code));
			expect(say('no_numbers')).toBe(texts['refused.noNumbers']);
			expect(say('blocked_word')).toBe(texts['refused.blockedWord']);
			expect(say('no_ideas_left')).toBe(texts['refused.noIdeasLeft']);
			expect(say('own_but')).toBe(texts['refused.ownBut']);
		}
	});

	it('says how long a but may be with the lengths the API documents, in each language', () => {
		expect(sayRefusal(t, kit, refusalOf('bad_but'))).toBe(
			`Write ${RATE_BUT.min} to ${RATE_BUT.max} characters, no links.`,
		);
		expect(sayRefusal(translatorOf(es), kit, refusalOf('bad_but'))).toBe(
			`Escribe entre ${RATE_BUT.min} y ${RATE_BUT.max} caracteres, sin enlaces.`,
		);
	});

	it('says those every game says alike in game-kit’s words', () => {
		expect(sayRefusal(t, kit, refusalOf('not_in_game'))).toBe(kit('kit.refused.notInGame'));
		expect(sayRefusal(t, kit, refusalOf('not_host'))).toBe(kit('kit.refused.notHost'));
		expect(sayRefusal(t, kit, refusalOf('rate_limited'))).toBe(kit('kit.refused.rateLimited'));
		expect(sayRefusal(t, kit, refusalOf('spectator'))).toBe(kit('kit.refused.watching'));
		expect(sayRefusal(t, kit, refusalOf('no_game'))).toBe(kit('kit.refused.noGame'));
	});

	it('says any other went wrong, with its code, as the production client does', () => {
		for (const code of ['bad_rating', 'a_newer_code', 'constructor', '__proto__'])
			expect(sayRefusal(t, kit, refusalOf(code)), code).toBe(
				kit('kit.refused.unexpected', { code }),
			);
	});
});

describe('the game’s asks', () => {
	/** What the screen says of a but refused with `code`. */
	async function noteOf(code: string) {
		const refused: ActionOutcome = { ok: false, why: 'refused', code };
		const asks = createRateAsks(() => Promise.resolve(refused));
		await asks.send('write', rateWriteBut(1, 'snores'), 7);
		return asks.state.note;
	}

	it('say why the room refused one, in the game’s words', async () => {
		expect(await noteOf('bad_but')).toEqual({
			kind: 'refused',
			ask: 'write',
			text: refusalOf('bad_but'),
			step: 7,
		});
		expect((await noteOf('not_host'))?.kind).toBe('refused');
	});

	it('say nothing of one that came too late, or in another phase, as the production client', async () => {
		for (const code of LATE) expect(await noteOf(code), code).toBeUndefined();
	});

	it('carry the step the player acted on', async () => {
		const sent: unknown[] = [];
		const asks = createRateAsks((action, options) => {
			sent.push(options);
			return Promise.resolve({ ok: true, answer: { t: 'ack', cid: 'c1' } });
		});
		await asks.send('write', rateWriteBut(1, 'snores'), 7);
		expect(sent).toEqual([{ atStep: 7 }]);
	});
});
