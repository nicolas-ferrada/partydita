import { describe, expect, it } from 'vitest';
import { shownChoice, type ChoiceTap } from './shownChoice';

const ANA = 'p-ana';
const CARO = 'p-caro';

describe('shownChoice', () => {
	// The player's private view as it came, which holds their vote for Ana.
	const heard = { round: 2, myVote: ANA };
	const tap = (choice: string, question: string | number = '2:false'): ChoiceTap<string> => ({
		choice,
		question,
		heard,
	});
	const now = (change: Partial<Parameters<typeof shownChoice<string>>[1]> = {}) => ({
		question: '2:false',
		heard,
		failed: false,
		server: ANA as string | null,
		...change,
	});

	it('shows the player’s tap at once, while its ask is on its way', () => {
		expect(shownChoice(tap(CARO), now())).toBe(CARO);
	});

	it('shows the server’s where the player tapped nothing', () => {
		expect(shownChoice(null, now())).toBe(ANA);
		expect(shownChoice(null, now({ server: null }))).toBeNull();
	});

	it('shows the server’s once the ask was refused, as for asking too fast', () => {
		expect(shownChoice(tap(CARO), now({ failed: true }))).toBe(ANA);
	});

	it('shows the server’s once the ask got no answer, even where it holds none', () => {
		expect(shownChoice(tap(CARO), now({ failed: true, server: null }))).toBeNull();
	});

	it('shows the server’s once a newer private view came, as after reconnecting', () => {
		expect(shownChoice(tap(CARO), now({ heard: { round: 2, myVote: ANA } }))).toBe(ANA);
		expect(shownChoice(tap(CARO), now({ heard: { round: 2, myVote: CARO }, server: CARO }))).toBe(
			CARO,
		);
	});

	it('starts each question clean, a runoff, the next round or the next index', () => {
		expect(shownChoice(tap(CARO), now({ question: '2:true', server: null }))).toBeNull();
		expect(shownChoice(tap(CARO), now({ question: '3:false', server: null }))).toBeNull();
		const answer: ChoiceTap<number> = { choice: 2, question: 4, heard };
		expect(shownChoice(answer, { question: 4, heard, failed: false, server: null })).toBe(2);
		expect(shownChoice(answer, { question: 5, heard, failed: false, server: null })).toBeNull();
	});

	it('shows a choice that isn’t a truthy value, as the first option', () => {
		const first: ChoiceTap<number> = { choice: 0, question: 4, heard };
		expect(shownChoice(first, { question: 4, heard, failed: false, server: 1 })).toBe(0);
	});
});
