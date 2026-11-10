import { AUDIENCE_SEAT, IMPOSTOR_PHASES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	audienceOf,
	BETO,
	DANI,
	PRIVATE,
	SEATED_PHASES,
	seatedView,
	snapshotOf,
	VIEWS,
	WORD,
	ZOE,
} from './fixtures';
import { screenOf } from './screen';

describe('screenOf', () => {
	it('reads every phase and its public view', () => {
		for (const phase of IMPOSTOR_PHASES) {
			expect(screenOf(snapshotOf(phase)).game?.phase, phase).toBe(phase);
		}
	});

	it('gives a civilian their word, from their private view, while the round hides it', () => {
		for (const phase of SEATED_PHASES) {
			const screen = screenOf(snapshotOf(phase, { own: PRIVATE.civilian() }));
			expect(screen.card, phase).toEqual({
				kind: 'civilian',
				word: WORD,
				category: expect.objectContaining({ id: 'fruits_vegetables' }),
			});
			expect(screen.watching, phase).toBe(false);
		}
	});

	it('tells the impostor they are, with the category and no word', () => {
		for (const phase of SEATED_PHASES) {
			const screen = screenOf(snapshotOf(phase, { own: PRIVATE.impostor() }));
			expect(screen.card.kind, phase).toBe('impostor');
			expect(JSON.stringify(screen.card), phase).not.toContain(WORD);
		}
	});

	it('gives one who watches no card, in every phase, and says they watch', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const screen = screenOf(
				snapshotOf(phase, { you: ZOE, watching: true, own: PRIVATE.spectator() }),
			);
			expect(screen.card, phase).toEqual({ kind: 'none' });
			expect(screen.watching, phase).toBe(true);
			expect(screen.myVote, phase).toBeNull();
		}
	});

	it('takes a member the game didn’t seat, or a spectator’s private view, as watching', () => {
		const unseated = screenOf(snapshotOf('clues', { you: ZOE, own: PRIVATE.civilian() }));
		expect(unseated).toMatchObject({ watching: true, card: { kind: 'none' } });
		const told = screenOf(snapshotOf('clues', { own: PRIVATE.spectator() }));
		expect(told).toMatchObject({ watching: true, card: { kind: 'none' } });
	});

	it('gives no card once the round is over and its word public', () => {
		for (const phase of ['round_result', 'game_over']) {
			expect(screenOf(snapshotOf(phase, { own: null })).card, phase).toEqual({ kind: 'none' });
		}
	});

	it('leaves out a private view of another round, as one that lags behind the public one', () => {
		const lagging = screenOf(snapshotOf('role_reveal', { own: PRIVATE.civilian(1, DANI) }));
		expect(lagging.card).toEqual({ kind: 'none' });
		expect(lagging.myVote).toBeNull();
	});

	it('gives the player’s vote in this ballot', () => {
		expect(screenOf(snapshotOf('vote', { own: PRIVATE.impostor(2, DANI) })).myVote).toBe(DANI);
	});

	it('says who hosts, and whether the room is live', () => {
		expect(screenOf(snapshotOf('clues')).hosting).toBe(false);
		expect(screenOf(snapshotOf('clues', { host: BETO })).hosting).toBe(true);
		expect(screenOf(snapshotOf('clues', { host: null })).hosting).toBe(false);
		expect(screenOf(snapshotOf('clues', { live: false })).live).toBe(false);
	});

	it('draws nothing for a phase this app doesn’t know, or a view off the API’s shape', () => {
		expect(screenOf(snapshotOf('encore', { view: VIEWS.clues })).game).toBeNull();
		expect(
			screenOf(snapshotOf('clues', { view: { ...VIEWS.clues, currentTurn: null } })).game,
		).toBeNull();
	});

	it('gives no card from a private view off the API’s shape', () => {
		const offShape = { ...PRIVATE.impostor(), word: WORD };
		const screen = screenOf(snapshotOf('clues', { own: offShape }));
		expect(screen.card).toEqual({ kind: 'none' });
		expect(JSON.stringify(screen.card)).not.toContain(WORD);
	});

	it('knows each seat by its id', () => {
		expect(screenOf(snapshotOf('clues')).seats.get(ANA)?.name).toBe('Ana');
	});
});

describe('screenOf, for someone in the audience', () => {
	it('plays as a detective in every phase where the view seats the audience, with no card', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const screen = screenOf(audienceOf(phase));
			expect(screen, phase).toMatchObject({
				you: AUDIENCE_SEAT,
				inAudience: true,
				detective: true,
				watching: false,
				card: { kind: 'none' },
				myVote: null,
			});
		}
	});

	it('watches until the view seats the audience, as from a round it came in after', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const { scores } = VIEWS[phase] as { scores: Record<string, number> };
			const players = Object.fromEntries(
				Object.entries(scores).filter(([id]) => id !== AUDIENCE_SEAT),
			);
			const view = { ...VIEWS[phase], scores: players };
			const screen = screenOf(audienceOf(phase, { view }));
			expect(screen, phase).toMatchObject({ detective: false, watching: true });
		}
	});

	it('reads no card or vote from a private view, as the Impostor has none for the seat', () => {
		for (const phase of SEATED_PHASES) {
			const screen = screenOf(audienceOf(phase, { own: PRIVATE.civilian(2, DANI) }));
			expect(screen.card, phase).toEqual({ kind: 'none' });
			expect(screen.myVote, phase).toBeNull();
			expect(JSON.stringify(screen.card), phase).not.toContain(WORD);
		}
	});

	it('never takes a member as a detective, the audience’s seat sitting or not', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const view = seatedView(phase);
			expect(screenOf(snapshotOf(phase, { view })).detective, phase).toBe(false);
		}
	});
});
