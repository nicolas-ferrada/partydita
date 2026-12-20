import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from './fixtures';
import { refusalOf, sayRefusal } from './refusals';
import { en } from './texts/en';

const t = translatorOf(en);

describe('a refusal', () => {
	it('says the game’s own codes in its words', () => {
		expect(sayRefusal(t, kit, refusalOf('bad_text'))).toBe(
			'Write between 3 and 60 characters, with letters.',
		);
		expect(sayRefusal(t, kit, refusalOf('own_step'))).toBe(en['refused.ownStep']);
	});

	it('says which drawing a report takes, and how to report its author instead', () => {
		expect(sayRefusal(t, kit, refusalOf('bad_target'))).toBe(en['refused.badTarget']);
	});

	it('says those every game says alike in game-kit’s', () => {
		expect(sayRefusal(t, kit, refusalOf('not_host'))).toBe('kit.refused.notHost');
	});
});
