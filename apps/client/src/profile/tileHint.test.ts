// Which tile's hint shows under a card's achievements: a press shows its tile's, in place of any
// other's, so one at a time, and the same press again hides it.
import { describe, expect, it } from 'vitest';
import { hintAfterPress } from './tileHint';

describe('a tile’s hint', () => {
	it('shows at a press, and hides at the same press again', () => {
		const shown = hintAfterPress(null, 'detective');
		expect(shown).toBe('detective');
		expect(hintAfterPress(shown, 'detective')).toBeNull();
	});

	it('shows one at a time: another tile’s press shows that one’s in its place', () => {
		expect(hintAfterPress('detective', 'chameleon')).toBe('chameleon');
		expect(hintAfterPress(hintAfterPress('detective', 'chameleon'), 'detective')).toBe('detective');
	});
});
