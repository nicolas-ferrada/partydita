import type { GameSnapshot } from '@partydita/game-kit';
import { describe, expect, it } from 'vitest';
import { AUDIENCE_OWN, audienceOf, OWN, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';
import { secretOf } from './secret';

const streaming = (room: GameSnapshot): GameSnapshot => ({ ...room, streamerMode: true });

describe('secretOf', () => {
	it('holds the player’s own hand in streamer mode while it’s played, from their own view', () => {
		expect(secretOf(screenOf(streaming(snapshotOf('play'))))).toEqual({
			mine: { cards: OWN.cards, hidden: 0, done: false },
			settled: false,
		});
	});

	it('holds it as the table shows it until the player’s own view of it comes', () => {
		const secret = secretOf(screenOf(streaming(snapshotOf('play', { own: null }))));
		expect(secret?.mine).toEqual({ cards: ['9S'], hidden: 2, done: false });
	});

	it('holds the hand that settled in the hand’s result, before and after the hands turn', () => {
		expect(secretOf(screenOf(streaming(snapshotOf('result'))))).toMatchObject({
			mine: { cards: VIEWS.result.hands['p-beto'].cards, hidden: 0, done: true },
			settled: true,
		});
	});

	it('holds the audience’s seat’s hand for someone in the audience, as secret to the table', () => {
		expect(secretOf(screenOf(streaming(audienceOf('play'))))?.mine).toEqual({
			cards: AUDIENCE_OWN.cards,
			hidden: 0,
			done: false,
		});
	});

	it('holds nothing out of streamer mode, where the hand shows where it always did', () => {
		for (const phase of ['play', 'result'] as const) {
			expect(secretOf(screenOf(snapshotOf(phase))), phase).toBeNull();
			const off = { ...snapshotOf(phase), streamerMode: false };
			expect(secretOf(screenOf(off)), phase).toBeNull();
		}
	});

	it('holds nothing without a hand of the player’s own: watching it, or on the podium', () => {
		expect(secretOf(screenOf(streaming(snapshotOf('play', { watching: true }))))).toBeNull();
		const notDealt = snapshotOf('play', { you: ZOE, own: null });
		expect(secretOf(screenOf(streaming(notDealt)))).toBeNull();
		expect(secretOf(screenOf(streaming(snapshotOf('game_over'))))).toBeNull();
	});
});
