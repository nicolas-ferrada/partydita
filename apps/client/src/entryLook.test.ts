import { characterFor } from '@partydita/plaza/characters';
import {
	CHARACTER_FREE_ACCESSORIES,
	characterKey,
	readCharacterKey,
	type CharacterAccessory,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { pickLook } from './entryLook';

/** A chance that gives `values` in turn, over and over. */
const chance = (...values: number[]) => {
	let i = 0;
	return () => values[i++ % values.length] ?? 0;
};

describe('pickLook', () => {
	it('saves exactly the character it shows, by its key, on the new guest', () => {
		for (let i = 0; i < 50; i += 1) {
			const look = pickLook(chance(i / 50));
			const key = characterKey(look.character);
			expect(look.save).toMatchObject({
				method: 'POST',
				path: '/api/account/profile',
				session: 'required',
				body: { character: key },
			});
			expect(readCharacterKey(key)).toEqual(look.character);
		}
	});

	it('picks as a new player’s id picks the one they wear until they choose, by the id it shows', () => {
		const look = pickLook(chance(0.25));
		expect(look.id).toBe('0.25');
		expect(look.character).toEqual(characterFor('0.25'));
	});

	it('picks only what every player may wear, so that the server takes it', () => {
		const free: readonly CharacterAccessory[] = CHARACTER_FREE_ACCESSORIES;
		for (let i = 0; i < 200; i += 1) {
			const { character } = pickLook(chance(i / 200));
			expect(free).toContain(character.accessory);
			expect(character.accent).not.toBe('gold');
			expect(character.face ?? 'none').toBe('none');
			expect(character.neck ?? 'none').toBe('none');
			expect(character.pattern ?? 'none').toBe('none');
		}
	});

	it('picks another look by another chance', () => {
		const keys = new Set(
			Array.from({ length: 30 }, (_, i) => characterKey(pickLook(chance(i / 30)).character)),
		);
		expect(keys.size).toBeGreaterThan(10);
	});
});
