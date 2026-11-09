import { describe, expect, it } from 'vitest';
import { ANA, BETO, OWN, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';

describe('what the screen draws from', () => {
	it('reads each phase and its view, and who the player is', () => {
		for (const phase of ['play', 'result', 'game_over'] as const) {
			const screen = screenOf(snapshotOf(phase));
			expect(screen.game?.phase, phase).toBe(phase);
			expect(screen.you).toBe(BETO);
			expect(screen.watching, phase).toBe(false);
			expect(screen.hosting).toBe(false);
		}
		expect(screenOf(snapshotOf('play', { you: ANA })).hosting).toBe(true);
	});

	it('draws nothing of a phase it doesn’t know, or a view off the API’s shape', () => {
		expect(screenOf(snapshotOf('auction')).game).toBeNull();
		const twoShowing = { ...VIEWS.play.hands[BETO], cards: ['9S', '7D'] };
		const peeked = { ...VIEWS.play, hands: { ...VIEWS.play.hands, [BETO]: twoShowing } };
		expect(screenOf(snapshotOf('play', { view: peeked })).game).toBeNull();
		const joker = { ...VIEWS.result.hands[BETO], cards: ['9S', 'JOKER'] };
		const marked = { ...VIEWS.result, hands: { ...VIEWS.result.hands, [BETO]: joker } };
		expect(screenOf(snapshotOf('result', { view: marked })).game).toBeNull();
		expect(screenOf(snapshotOf('result', { view: VIEWS.play })).game).toBeNull();
	});

	it('draws nothing of a view of other rules than the duel’s', () => {
		for (const rules of ['v1', undefined]) {
			const view = { ...VIEWS.play, rules };
			expect(screenOf(snapshotOf('play', { view })).game, String(rules)).toBeNull();
		}
	});

	it('has the player watch where the room says so, or the view’s players leave them out', () => {
		expect(screenOf(snapshotOf('play', { you: ZOE })).watching).toBe(true);
		expect(screenOf(snapshotOf('play', { watching: true })).watching).toBe(true);
		expect(screenOf(snapshotOf('game_over', { you: ZOE })).watching).toBe(true);
		expect(screenOf(snapshotOf('auction', { you: ZOE })).watching).toBe(false);
	});

	it('has the player watch a hand they weren’t dealt into', () => {
		for (const phase of ['play', 'result'] as const) {
			const hands = Object.fromEntries(
				Object.entries(VIEWS[phase].hands).filter(([id]) => id !== BETO),
			);
			const view = { ...VIEWS[phase], hands };
			expect(screenOf(snapshotOf(phase, { view })).watching, phase).toBe(true);
		}
	});

	it('reads the player’s own cards from their view of the hand on screen', () => {
		expect(screenOf(snapshotOf('play')).own).toEqual(OWN);
	});

	it('reads none from their view of another hand, as the last one’s for a moment', () => {
		expect(screenOf(snapshotOf('play', { own: { ...OWN, hand: 2 } })).own).toBeNull();
	});

	it('reads none without one: no view of their own, once it settled, or off the API’s shape', () => {
		expect(screenOf(snapshotOf('play', { own: null })).own).toBeNull();
		expect(screenOf(snapshotOf('result')).own).toBeNull();
		expect(screenOf(snapshotOf('play', { own: { ...OWN, cards: ['ZZ'] } })).own).toBeNull();
		expect(screenOf(snapshotOf('auction', { own: OWN })).own).toBeNull();
	});
});
