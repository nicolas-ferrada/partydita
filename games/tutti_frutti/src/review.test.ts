import { createAsks, type ActionOutcome, type GameSeat } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	tuttiFruttiSetObjection,
	type TuttiFruttiGroup,
	type TuttiFruttiReviewCategory,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import {
	articleOf,
	canObject,
	marked,
	objectingOf,
	objectorsOf,
	readyOf,
	reviewAt,
	standingOf,
	stepOf,
} from './review';

const ANA = 'p-ana';
const BETO = 'p-beto';
const CARO = 'p-caro';
const DANI = 'p-dani';
const BOT = '@bot-1';

const group = (extra: Partial<TuttiFruttiGroup> = {}): TuttiFruttiGroup => ({
	id: 0,
	text: 'Magenta',
	authors: [ANA],
	flag: null,
	objectors: [],
	valid: null,
	points: null,
	...extra,
});

const category = (
	id: string,
	votable: boolean,
	groups: readonly TuttiFruttiGroup[] = [],
): TuttiFruttiReviewCategory => ({
	id,
	name: id,
	groups,
	wrongLetter: [],
	blocked: [],
	empty: [],
	answered: groups.length,
	votable,
	resolved: false,
});

const seat = (id: string, extra: Partial<GameSeat> = {}): GameSeat => ({
	id,
	name: id,
	avatar: null,
	bot: false,
	away: false,
	...extra,
});

describe('stepOf', () => {
	it('places the category under review among those that get a step', () => {
		const review = [
			category('animal', true),
			category('color', false),
			category('country', true),
			category('fruit', true),
		];
		expect(stepOf({ review, reviewIndex: 2 })).toEqual({
			category: review[2],
			position: 2,
			count: 3,
		});
		expect(stepOf({ review, reviewIndex: 0 })).toMatchObject({ position: 1, count: 3 });
	});

	it('says nothing where the view has no category under review', () => {
		expect(stepOf({ review: [category('animal', true)], reviewIndex: 1 })).toBeNull();
	});
});

describe('readyOf', () => {
	const seats = new Map([
		[ANA, seat(ANA)],
		[BETO, seat(BETO)],
		[CARO, seat(CARO, { away: true })],
		[BOT, seat(BOT, { bot: true })],
	]);
	const seatOf = (id: string) => seats.get(id);

	it('counts the people who play and are in, never the bots', () => {
		expect(readyOf({ players: [ANA, BETO, CARO, BOT], ready: [ANA] }, seatOf)).toEqual({
			ready: 1,
			total: 2,
		});
		expect(readyOf({ players: [ANA, BETO, CARO, BOT], ready: [ANA, BOT] }, seatOf)).toEqual({
			ready: 1,
			total: 2,
		});
	});

	it('keeps one who said they’re ready and then stepped away', () => {
		expect(readyOf({ players: [ANA, BETO, CARO, BOT], ready: [ANA, CARO] }, seatOf)).toEqual({
			ready: 2,
			total: 3,
		});
	});

	it('counts one who left the room’s seats as a person', () => {
		expect(readyOf({ players: [ANA, DANI], ready: [] }, seatOf)).toEqual({ ready: 0, total: 2 });
	});
});

describe('standingOf', () => {
	it('shows what the server says a group is worth and whether it’s voided, as it comes', () => {
		expect(standingOf(group({ worth: 10, against: 0, need: 2, voided: false }))).toEqual({
			worth: 10,
			voided: false,
			tally: null,
		});
		// Numbers the rules would never give: the screen counts nothing again.
		expect(
			standingOf(group({ objectors: [BETO], worth: 7, against: 0, need: 9, voided: true })),
		).toEqual({ worth: 7, voided: true, tally: { against: 0, need: 9 } });
	});

	it('tells how many objections count toward voiding it once anyone objects', () => {
		const objected = group({ objectors: [BETO, CARO], worth: 5, against: 1, need: 2 });
		expect(standingOf({ ...objected, voided: false }).tally).toEqual({ against: 1, need: 2 });
		expect(standingOf({ ...objected, objectors: [], voided: false }).tally).toBeNull();
	});

	it('tells no count where nobody who may object is here, so nothing voids it', () => {
		const standing = standingOf(
			group({ objectors: [BETO], worth: 20, against: 0, need: null, voided: false }),
		);
		expect(standing).toEqual({ worth: 20, voided: false, tally: null });
	});

	it('shows no points and no count where the view doesn’t say them', () => {
		expect(standingOf(group({ objectors: [BETO] }))).toEqual({
			worth: null,
			voided: false,
			tally: null,
		});
	});
});

describe('objectorsOf', () => {
	it('lists who objects in the room’s order, then anyone else', () => {
		expect(objectorsOf(group({ objectors: [DANI, CARO, ANA] }), [ANA, BETO, CARO])).toEqual([
			ANA,
			CARO,
			DANI,
		]);
	});
});

describe('canObject', () => {
	it('lets a player object to someone else’s answer only', () => {
		expect(canObject(group({ authors: [ANA] }), BETO, false)).toBe(true);
		expect(canObject(group({ authors: [ANA, BETO] }), BETO, false)).toBe(false);
		expect(canObject(group({ authors: [ANA, AUDIENCE_SEAT] }), BETO, false)).toBe(true);
	});

	it('never lets one who watches object', () => {
		expect(canObject(group({ authors: [ANA] }), BETO, true)).toBe(false);
	});
});

describe('articleOf', () => {
	it('names the leading article the answer starts with', () => {
		expect(articleOf('La Paz', ['el', 'la', 'los', 'las'])).toBe('la');
		expect(articleOf('  Los Ángeles', ['el', 'la', 'los', 'las'])).toBe('los');
		expect(articleOf('An Apple', ['the', 'a', 'an'])).toBe('an');
	});

	it('names its first word where none of the view’s articles leads it', () => {
		expect(articleOf('Un verano', ['el', 'la'])).toBe('un');
	});
});

describe('the player’s objections', () => {
	const at = reviewAt({ round: 2, reviewIndex: 1 });
	const mine = group({ id: 1, authors: [ANA] });

	it('shows the view’s truth while nothing is on its way', () => {
		expect(objectingOf(mine, BETO, null, at, false)).toBe(false);
		expect(objectingOf({ ...mine, objectors: [BETO] }, BETO, null, at, false)).toBe(true);
	});

	it('shows a tap at once while it’s on its way', () => {
		const marks = marked(null, at, 1, true, false);
		expect(objectingOf(mine, BETO, marks, at, true)).toBe(true);
		const back = marked(marks, at, 1, false, true);
		expect(objectingOf({ ...mine, objectors: [BETO] }, BETO, back, at, true)).toBe(false);
	});

	it('keeps each group’s last tap while others are on their way', () => {
		const marks = marked(marked(null, at, 0, true, false), at, 1, true, true);
		expect(objectingOf(group({ id: 0 }), BETO, marks, at, true)).toBe(true);
		expect(objectingOf(mine, BETO, marks, at, true)).toBe(true);
		expect(objectingOf(group({ id: 2 }), BETO, marks, at, true)).toBe(false);
	});

	it('forgets the taps once nothing is on its way, and starts over at the next one', () => {
		const marks = marked(null, at, 0, true, false);
		expect(marked(marks, at, 1, true, false).groups).toEqual(new Map([[1, true]]));
	});

	it('never shows a tap of another category or round', () => {
		const marks = marked(null, '2:0', 1, true, false);
		expect(objectingOf(mine, BETO, marks, at, true)).toBe(false);
		expect(marked(marks, at, 0, true, true).groups).toEqual(new Map([[0, true]]));
	});

	it('goes back to the view’s truth once the room refuses it', async () => {
		let answer: (outcome: ActionOutcome) => void = () => {};
		const asks = createAsks<'objection', string>(
			() => new Promise((resolve) => (answer = resolve)),
			(code) => code,
		);
		const view = { ...mine, objectors: [] };
		const marks = marked(null, at, 1, true, asks.state.waiting.includes('objection'));
		const sent = asks.send('objection', tuttiFruttiSetObjection(2, 1, 1, true), 7);
		const waiting = () => asks.state.waiting.includes('objection');
		expect(objectingOf(view, BETO, marks, at, waiting())).toBe(true);
		answer({ ok: false, why: 'refused', code: 'rate_limited' });
		await sent;
		expect(objectingOf(view, BETO, marks, at, waiting())).toBe(false);
		expect(asks.state.note).toMatchObject({ kind: 'refused', text: 'rate_limited' });
	});

	it('shows the view’s truth once the room takes it', async () => {
		let answer: (outcome: ActionOutcome) => void = () => {};
		const asks = createAsks<'objection', string>(
			() => new Promise((resolve) => (answer = resolve)),
			(code) => code,
		);
		const marks = marked(null, at, 1, true, false);
		const sent = asks.send('objection', tuttiFruttiSetObjection(2, 1, 1, true), 7);
		const waiting = () => asks.state.waiting.includes('objection');
		answer({ ok: true, answer: { t: 'ack', cid: 'c1' } });
		await sent;
		// The room's answer brought the view with the objection in it.
		expect(objectingOf({ ...mine, objectors: [BETO] }, BETO, marks, at, waiting())).toBe(true);
		expect(objectingOf(mine, BETO, marks, at, waiting())).toBe(false);
	});
});

describe('reviewAt', () => {
	it('tells each category of each round apart', () => {
		expect(reviewAt({ round: 2, reviewIndex: 1 })).not.toBe(reviewAt({ round: 2, reviewIndex: 0 }));
		expect(reviewAt({ round: 2, reviewIndex: 1 })).not.toBe(reviewAt({ round: 3, reviewIndex: 1 }));
	});
});
