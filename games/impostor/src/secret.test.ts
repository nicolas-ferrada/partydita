import type { GameSnapshot } from '@partydita/game-kit';
import { IMPOSTOR_PHASES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { audienceOf, PRIVATE, SEATED_PHASES, snapshotOf, VIEWS, WORD, ZOE } from './fixtures';
import { screenOf } from './screen';
import { secretOf } from './secret';

const streaming = (room: GameSnapshot): GameSnapshot => ({ ...room, streamerMode: true });

describe('secretOf', () => {
	it('holds the player’s card in streamer mode, a civilian’s or the impostor’s, through the round', () => {
		for (const phase of SEATED_PHASES) {
			const civilian = secretOf(
				screenOf(streaming(snapshotOf(phase, { own: PRIVATE.civilian() }))),
			);
			expect(civilian, phase).toEqual({
				card: expect.objectContaining({ kind: 'civilian', word: WORD }),
				turnDownOn: 2,
			});
			const impostor = secretOf(
				screenOf(streaming(snapshotOf(phase, { own: PRIVATE.impostor() }))),
			);
			expect(impostor, phase).toEqual({
				card: expect.objectContaining({ kind: 'impostor' }),
				turnDownOn: 2,
			});
		}
	});

	it('turns down at each new round, and at no phase within one', () => {
		const turns = (round: number) =>
			SEATED_PHASES.map(
				(phase) =>
					secretOf(
						screenOf(
							streaming(
								snapshotOf(phase, {
									view: { ...(VIEWS[phase] as object), round },
									own: PRIVATE.civilian(round),
								}),
							),
						),
					)?.turnDownOn,
			);
		expect(new Set(turns(2))).toEqual(new Set([2]));
		expect(new Set(turns(3))).toEqual(new Set([3]));
	});

	it('holds nothing out of streamer mode, where the card shows where it always did', () => {
		for (const phase of SEATED_PHASES) {
			for (const own of [PRIVATE.civilian(), PRIVATE.impostor()]) {
				expect(secretOf(screenOf(snapshotOf(phase, { own }))), phase).toBeNull();
				const off = { ...snapshotOf(phase, { own }), streamerMode: false };
				expect(secretOf(screenOf(off)), phase).toBeNull();
			}
		}
	});

	it('holds nothing without a card of the player’s own: watching, in the audience or once the word is public', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const watching = snapshotOf(phase, { you: ZOE, watching: true, own: PRIVATE.spectator() });
			expect(secretOf(screenOf(streaming(watching))), phase).toBeNull();
			expect(secretOf(screenOf(streaming(audienceOf(phase)))), phase).toBeNull();
		}
		for (const phase of ['round_result', 'game_over'] as const) {
			expect(secretOf(screenOf(streaming(snapshotOf(phase)))), phase).toBeNull();
		}
		// The last round's, as a private view a moment behind the public one.
		const late = snapshotOf('role_reveal', { own: PRIVATE.civilian(1) });
		expect(secretOf(screenOf(streaming(late)))).toBeNull();
	});
});
