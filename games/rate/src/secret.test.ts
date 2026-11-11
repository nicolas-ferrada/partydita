import type { GameSnapshot } from '@partydita/game-kit';
import { RATE_PHASES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { audienceOf, NUMBER, PRIVATE, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';
import { secretOf } from './secret';

const streaming = (room: GameSnapshot): GameSnapshot => ({ ...room, streamerMode: true });

/** Beto's screen in each phase of the round that holds his number, with his view of it. */
const holding = (round = 1) =>
	[
		['writing', PRIVATE.writing(round)],
		['rating', PRIVATE.rating(1, round)],
		['reveal', PRIVATE.reveal(round)],
	].map(([phase, own]) =>
		snapshotOf(phase as string, { view: { ...VIEWS[phase as 'writing'], round }, own }),
	);

describe('secretOf', () => {
	it('holds the player’s number in streamer mode, while they write, rate and see each but revealed', () => {
		for (const room of holding()) {
			expect(secretOf(screenOf(streaming(room))), room.phase).toEqual({
				number: NUMBER,
			});
		}
	});

	it('holds nothing out of streamer mode, where the number shows where it always did', () => {
		for (const room of holding()) {
			expect(secretOf(screenOf(room)), room.phase).toBeNull();
			expect(secretOf(screenOf({ ...room, streamerMode: false })), room.phase).toBeNull();
		}
	});

	it('holds nothing without a number of the player’s own: watching, in the audience or after the round', () => {
		for (const phase of RATE_PHASES) {
			const watching = snapshotOf(phase, { you: ZOE, watching: true, own: PRIVATE.spectator() });
			expect(secretOf(screenOf(streaming(watching))), phase).toBeNull();
			expect(secretOf(screenOf(streaming(audienceOf(phase)))), phase).toBeNull();
		}
		expect(
			secretOf(screenOf(streaming(snapshotOf('round_result', { own: PRIVATE.over() })))),
		).toBeNull();
		expect(
			secretOf(screenOf(streaming(snapshotOf('writing', { own: PRIVATE.writing(1, null) })))),
		).toBeNull();
	});
});
