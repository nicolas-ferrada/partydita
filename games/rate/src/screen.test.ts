import { AUDIENCE_SEAT, RATE_PHASES } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, audienceOf, BETO, NUMBER, PRIVATE, snapshotOf, VIEWS, ZOE } from './fixtures';
import { screenOf } from './screen';

describe('screenOf', () => {
	it('reads every phase’s view, and who the player is', () => {
		for (const phase of RATE_PHASES) {
			const screen = screenOf(snapshotOf(phase));
			expect(screen.game?.phase, phase).toBe(phase);
			expect(screen.you).toBe(BETO);
			expect(screen.hosting).toBe(false);
			expect(screen.watching).toBe(false);
		}
		expect(screenOf(snapshotOf('writing', { you: ANA })).hosting).toBe(true);
	});

	it('draws nothing for a phase this app doesn’t know, or a view off the API’s shape', () => {
		expect(screenOf(snapshotOf('a_newer_phase')).game).toBeNull();
		expect(screenOf(snapshotOf('writing', { view: { round: 'one' } })).game).toBeNull();
		expect(screenOf(snapshotOf('rating', { view: VIEWS.writing })).game).toBeNull();
	});

	it('tells one who watches, as the room says, as the view leaves them out, or as their own view does', () => {
		expect(screenOf(snapshotOf('writing', { you: ZOE })).watching).toBe(true);
		expect(screenOf(snapshotOf('writing', { watching: true })).watching).toBe(true);
		expect(screenOf(snapshotOf('writing', { own: PRIVATE.spectator() })).watching).toBe(true);
	});

	it('reads the player’s number while they write, guess and see the reveal, for the round on screen', () => {
		expect(screenOf(snapshotOf('writing', { own: PRIVATE.writing() })).number).toBe(NUMBER);
		expect(screenOf(snapshotOf('rating', { own: PRIVATE.rating() })).number).toBe(NUMBER);
		expect(screenOf(snapshotOf('reveal', { own: PRIVATE.reveal() })).number).toBe(NUMBER);
		expect(screenOf(snapshotOf('round_result', { own: PRIVATE.over() })).number).toBeNull();
		// The last round's lingers a moment as the next one starts.
		const next = { ...VIEWS.writing, round: 2 };
		expect(screenOf(snapshotOf('writing', { view: next, own: PRIVATE.reveal() })).number).toBe(
			null,
		);
		// One dealt none, as one seated after the deal.
		expect(screenOf(snapshotOf('writing', { own: PRIVATE.writing(1, null) })).number).toBeNull();
	});

	it('reads the player’s but and idea only while they write, and only for the round on screen', () => {
		expect(screenOf(snapshotOf('writing', { own: PRIVATE.writing() })).writing).toEqual({
			but: 'tips the waiter in coins',
			idea: 'always replies to emails at 3 a.m.',
			ideasLeft: 3,
		});
		// The writing's lingers a moment as the rating starts.
		expect(screenOf(snapshotOf('rating', { own: PRIVATE.writing() })).writing).toBeNull();
		const next = { ...VIEWS.writing, round: 2 };
		expect(screenOf(snapshotOf('writing', { view: next, own: PRIVATE.writing() })).writing).toBe(
			null,
		);
	});

	it('reads the player’s guess, and whether the but is theirs, only for the but on screen', () => {
		expect(screenOf(snapshotOf('rating', { own: PRIVATE.rating() })).rating).toEqual({
			own: false,
			guess: 8,
		});
		// The last but's lingers a moment as the next one comes on screen.
		expect(screenOf(snapshotOf('rating', { own: PRIVATE.rating(0) })).rating).toBeNull();
		expect(screenOf(snapshotOf('reveal', { own: PRIVATE.rating() })).rating).toBeNull();
		expect(screenOf(snapshotOf('rating', { own: PRIVATE.writing() })).rating).toBeNull();
	});

	it('reads nothing private of one who watches, nor a private view off the API’s shape', () => {
		const watching = snapshotOf('rating', { you: ZOE, own: PRIVATE.rating() });
		expect(screenOf(watching)).toMatchObject({ number: null, writing: null, rating: null });
		const off = screenOf(snapshotOf('rating', { own: { round: 1, role: 'player' } }));
		expect(off).toMatchObject({ number: null, writing: null, rating: null });
		expect(off.game?.phase).toBe('rating');
	});
});

describe('screenOf, for someone in the audience', () => {
	it('plays the audience’s seat where the view seats it, and watches until it does', () => {
		for (const phase of RATE_PHASES) {
			expect(screenOf(audienceOf(phase)), phase).toMatchObject({
				you: AUDIENCE_SEAT,
				inAudience: true,
				watching: false,
			});
			const unseated = screenOf(audienceOf(phase, { view: VIEWS[phase] }));
			expect(unseated.watching, phase).toBe(true);
		}
	});

	it('reads no number, but or guess from a private view, as Rate has none for the seat', () => {
		const owns = {
			writing: PRIVATE.writing(),
			rating: PRIVATE.rating(),
			reveal: PRIVATE.reveal(),
		} as const;
		for (const [phase, own] of Object.entries(owns)) {
			const screen = screenOf(audienceOf(phase as keyof typeof owns, { own }));
			expect(screen, phase).toMatchObject({ number: null, writing: null, rating: null });
		}
	});
});
