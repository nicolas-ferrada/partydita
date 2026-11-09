import { describe, expect, it } from 'vitest';
import { snapshotOf, VIEWS } from './fixtures';
import { askHeight, needsHeight } from './heightAsk';
import { screenOf } from './screen';

type Phase = keyof typeof VIEWS;

/** The game as the screen reads it, in `phase`, with its view changed by `change`. */
const gameIn = (phase: Phase, change: object = {}) =>
	screenOf(snapshotOf(phase, { view: { ...VIEWS[phase], ...change } })).game;

/** The screen's asks for the height: how many it made, and how many it let go. */
function fakeClaims() {
	const claims = { asked: 0, letGo: 0 };
	const claim = () => {
		claims.asked += 1;
		return () => void (claims.letGo += 1);
	};
	return { claims, claim };
}

describe('needsHeight', () => {
	it('needs it through the questions and their reveals', () => {
		expect(needsHeight(gameIn('question'))).toBe(true);
		expect(needsHeight(gameIn('question', { opensAt: Number.MAX_SAFE_INTEGER }))).toBe(true);
		expect(needsHeight(gameIn('reveal'))).toBe(true);
	});

	it('needs it no more at the podium, nor while there’s nothing to draw', () => {
		expect(needsHeight(gameIn('game_over'))).toBe(false);
		expect(needsHeight(null)).toBe(false);
	});
});

describe('askHeight', () => {
	it('asks at the first question, and holds that one ask through every question and reveal', () => {
		const { claims, claim } = fakeClaims();
		const height = askHeight(claim);
		height.follow(gameIn('question', { index: 0 }));
		expect(claims).toEqual({ asked: 1, letGo: 0 });
		for (let index = 0; index < 10; index++) {
			height.follow(gameIn('question', { index }));
			height.follow(gameIn('question', { index, answered: [] }));
			height.follow(gameIn('reveal', { index }));
			height.follow(gameIn('reveal', { index }));
		}
		expect(claims).toEqual({ asked: 1, letGo: 0 });
	});

	it('lets go at the podium, once', () => {
		const { claims, claim } = fakeClaims();
		const height = askHeight(claim);
		height.follow(gameIn('reveal'));
		height.follow(gameIn('game_over'));
		height.follow(gameIn('game_over'));
		expect(claims).toEqual({ asked: 1, letGo: 1 });
	});

	it('asks for nothing on a first screen at the podium', () => {
		const { claims, claim } = fakeClaims();
		const height = askHeight(claim);
		height.follow(gameIn('game_over'));
		height.letGo();
		expect(claims).toEqual({ asked: 0, letGo: 0 });
	});

	it('lets go as the screen goes, once', () => {
		const { claims, claim } = fakeClaims();
		const height = askHeight(claim);
		height.follow(gameIn('question'));
		height.letGo();
		height.letGo();
		expect(claims).toEqual({ asked: 1, letGo: 1 });
	});
});
