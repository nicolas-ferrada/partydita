// 21 for someone in the audience, drawn to HTML in English and Spanish, as the production client's:
// the audience's seat's hand, theirs alone, under "The audience's hand", every card of it from the
// seat's own view, with Hit and Stand, which vote, and what they voted; never on a player's screen,
// which shows the seat's row as anyone's. Once every hand turned, the audience's last decision of
// the hand, for everyone: "Audience: Stand (64%)". And the pure parts: the decision voted on, the
// vote shown, the hit or stand a press sends, and the room's last vote on the hand on screen.
import {
	namesOf,
	placeFocus,
	type ChoiceTap,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	readTwentyOneGame,
	twentyOneHit,
	twentyOneStand,
	twentyOneTurnAt,
	type AudienceVote,
} from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { decisionKeyOf, handVoteKeyOf, votedOf, voteWordOf } from './audience';
import {
	AUDIENCE_OWN,
	AUDIENCE_VIEWS,
	audienceOf,
	contextOf,
	kit,
	snapshotOf,
	translatorOf,
	VIEWS,
} from './fixtures';
import Game from './Game.svelte';
import { rowLabel } from './labels';
import { decisionOf, type Decision } from './mine';
import MyHand from './parts/MyHand.svelte';
import type { Play } from './play';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** When every hand of the fixtures' result has turned, on the server's clock. */
const TURNED = twentyOneTurnAt(VIEWS.result);

/** The screen's HTML at `now` on the server's clock, without the markers Svelte leaves. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en>, now = 0): string =>
	render(Game, {
		props: { context: contextOf(room, t, () => new Promise(() => {}), now) },
	}).body.replace(/<!--.*?-->/gs, '');

/** The player's own hand, at the foot of their table's card, up to the other tables, if any. */
const mineOf = (html: string): string => {
	const start = html.indexOf('<div class="mine');
	const end = html.indexOf('<div class="side', start);
	return html.slice(start, end < 0 ? undefined : end);
};

/** The hand's title, as its panel says it. */
const titleOf = (html: string): string | undefined =>
	/<p class="title[^"]*">([^<]*)<\/p>/.exec(mineOf(html))?.[1]?.trim();

/** What a screen reader hears of each row of cards, the rivals' first, then the player's own. */
const labelsOf = (html: string): string[] =>
	[...html.matchAll(/role="img" aria-label="([^"]*)"/g)].map(([, label]) => label ?? '');

/** The player's own total. */
const totalOf = (html: string): string | undefined =>
	/<p class="total[^"]*">([^<]*)<\/p>/.exec(mineOf(html))?.[1]?.trim();

/** Hit and Stand, by their places. */
const actionsOf = (html: string): string[] =>
	[...html.matchAll(/data-place="(hit|stand)"/g)].map(([, place]) => place ?? '');

/** The audience's vote line over Hit and Stand, as it shows: not where it only keeps its place. */
const voteOf = (html: string): string | undefined =>
	/<p class="vote[^"]*">([^<]*)<\/p>/.exec(shownOf(html))?.[1]?.trim();

/** The vote line kept unseen in Hit and Stand's place, once the hand is done. */
const keptVoteOf = (html: string): string | undefined =>
	/<p class="vote[^"]*">([^<]*)<\/p>/.exec(keptOf(html))?.[1]?.trim();

/** What keeps Hit and Stand's place unseen once the hand is done, whole, or nothing. */
function keptOf(html: string): string {
	const start = html.search(/<div class="kept[\s"]/);
	if (start < 0) return '';
	const tags = /<div[\s>]|<\/div>/g;
	tags.lastIndex = start + 1;
	let depth = 1;
	for (let tag = tags.exec(html); tag !== null; tag = tags.exec(html)) {
		depth += tag[0] === '</div>' ? -1 : 1;
		if (depth === 0) return html.slice(start, tag.index + tag[0].length);
	}
	return html.slice(start);
}

/** What shows: the screen without what keeps a place unseen. */
const shownOf = (html: string): string => html.replace(keptOf(html), '');

/** The line under the player's hand: "Audience: Stand (64%)", as game-kit words it. */
const lineOf = (html: string): string | undefined =>
	/<p class="line[^"]*">[\s\S]*?<span class="words[^"]*">([^<]*)<\/span>/.exec(html)?.[1]?.trim();

/** The seat's last decision of the third hand, a stand on its three cards: 16 of 25 votes. */
const STOOD: AudienceVote = { game: 'twenty_one', key: '3:3', counts: [9, 16], value: 1 };

/** `room` with the room's audience, whose last closed vote is `last`. */
const withLast = (room: GameSnapshot, last: AudienceVote | null): GameSnapshot => ({
	...room,
	crowd: { count: 25, top: [], last },
});

/** Beto's screen, a player's, with the audience's seat dealt in at the other table. */
const betosOf = (phase: 'play' | 'result'): GameSnapshot =>
	snapshotOf(phase, { view: AUDIENCE_VIEWS[phase] });

describe('the audience’s hand', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows the seat’s whole hand to someone in the audience, with Hit and Stand to vote', () => {
			const html = draw(audienceOf('play'), t);
			expect(titleOf(html)).toBe(t('audience.hand'));
			expect(html).not.toContain(`>${t('hand.title')}<`);
			expect(labelsOf(mineOf(html))[0]).toBe(rowLabel(t, AUDIENCE_OWN.cards));
			expect(totalOf(html)).toBe('16');
			expect(actionsOf(html)).toEqual(['hit', 'stand']);
			expect(voteOf(html)).toBe(t('audience.decide'));
			// The table's card, the seat's hand at its foot, rings while the decision waits.
			expect(html).toMatch(/class="panel highlight/);
		});

		it('says how the seat’s hand stands once it’s done, with nothing to vote', () => {
			const html = draw(audienceOf('play', { own: { ...AUDIENCE_OWN, done: true } }), t);
			expect(titleOf(html)).toBe(t('audience.hand'));
			expect(actionsOf(html)).toEqual([]);
			expect(voteOf(html)).toBeUndefined();
			// Their place, the vote line's with Hit and Stand's, stays, unseen.
			expect(keptVoteOf(html)).toBe(t('audience.decide'));
		});

		it('tells someone in the audience they watch before the seat is dealt in', () => {
			const html = draw(
				{ ...snapshotOf('play', { you: AUDIENCE_SEAT, own: null }), inAudience: true },
				t,
			);
			expect(html).toContain(t('watching'));
			expect(actionsOf(html)).toEqual([]);
			expect(html).not.toContain(t('audience.hand'));
			expect(voteOf(html)).toBeUndefined();
		});

		it('never shows on a player’s screen, which shows the seat as anyone at another table', () => {
			const html = draw(betosOf('play'), t);
			expect(titleOf(html)).toBe(t('hand.title'));
			expect(html).not.toContain(t('audience.hand'));
			expect(voteOf(html)).toBeUndefined();
			// The seat's table: a line that names it, and none of its cards.
			expect(labelsOf(html)).not.toContain(rowLabel(t, ['QS'], 2));
			expect(labelsOf(html)).not.toContain(rowLabel(t, AUDIENCE_OWN.cards));
			expect(html).toMatch(
				new RegExp(`<span class="name[^"]*">${kit('scoreboard.audience')}</span>`),
			);
		});
	});
});

describe('the audience’s last decision of the hand', () => {
	describe.each(LANGUAGES)('in %s', (_, t) => {
		it('shows under the player’s hand once every hand turned, to everyone', () => {
			const said = kit('kit.audienceLine', { option: t('hand.stand'), percent: 64 });
			for (const room of [audienceOf('result'), betosOf('result')]) {
				expect(lineOf(draw(withLast(room, STOOD), t, TURNED)), room.you).toBe(said);
			}
			const hit = { ...STOOD, key: '3:2', counts: [7, 3], value: 0 };
			expect(lineOf(draw(withLast(betosOf('result'), hit), t, TURNED))).toBe(
				kit('kit.audienceLine', { option: t('hand.hit'), percent: 70 }),
			);
		});

		it('ranks the seat in the points under it by its crowd, named as theirs in the audience', () => {
			const points = (html: string): string => html.slice(html.indexOf('<div class="points'));
			const theirs = points(draw(audienceOf('result'), t, TURNED));
			const betos = points(draw(betosOf('result'), t, TURNED));
			for (const html of [theirs, betos]) {
				expect(html).toMatch(/<span class="face[\s"][^>]*><span class="crowd[\s"]/);
			}
			expect(theirs).toContain(kit('kit.you', { name: kit('scoreboard.audience') }));
			expect(betos).toContain(`>${kit('scoreboard.audience')}<`);
		});

		it('shows nothing before every hand turned, nor while the room holds it back', () => {
			expect(lineOf(draw(withLast(betosOf('result'), STOOD), t))).toBeUndefined();
			expect(lineOf(draw(withLast(betosOf('result'), null), t, TURNED))).toBeUndefined();
			expect(lineOf(draw(betosOf('result'), t, TURNED))).toBeUndefined();
		});

		it('keeps its place, unseen, while the seat plays the hand, which only a computer’s styles keep', () => {
			const kept =
				/<div class="audience unsaid[^"]*"><p class="line kept[^"]*" aria-hidden="true">/;
			for (const room of [betosOf('play'), betosOf('result'), audienceOf('play')]) {
				expect(draw(room, t), room.phase).toMatch(kept);
			}
			expect(draw(withLast(betosOf('result'), STOOD), t, TURNED)).toMatch(
				/<div class="audience[^"]*"><p class="line[^"]*">/,
			);
			expect(draw(withLast(betosOf('result'), STOOD), t, TURNED)).not.toContain('unsaid');
			// Where the seat sits the hand out, no place for it.
			expect(draw(snapshotOf('play'), t)).not.toContain('class="audience');
		});

		it('shows nothing for another hand’s decision, or another game’s vote', () => {
			for (const last of [
				{ ...STOOD, key: '2:3' },
				{ ...STOOD, game: 'shuffle', key: `3@1767225600000:3:3` },
				{ ...STOOD, game: 'rate', key: '3:3' },
			]) {
				expect(
					lineOf(draw(withLast(betosOf('result'), last), t, TURNED)),
					last.key,
				).toBeUndefined();
			}
		});
	});
});

describe('decisionKeyOf', () => {
	it('names the decision open by the hand and the seat’s card count, the table’s until its own view', () => {
		expect(decisionKeyOf(3, { cards: AUDIENCE_OWN.cards, hidden: 0, done: false })).toBe('3:3');
		expect(decisionKeyOf(3, { cards: ['QS'], hidden: 2, done: false })).toBe('3:3');
		expect(decisionKeyOf(4, { cards: ['QS', '4H'], hidden: 0, done: false })).toBe('4:2');
	});
});

describe('votedOf', () => {
	const tap = (choice: Decision, question = '3:3'): ChoiceTap<Decision> => ({
		choice,
		question,
		heard: AUDIENCE_OWN,
	});

	it('shows the member’s vote on the decision open, whatever view of the seat comes', () => {
		expect(votedOf(tap('stand'), { question: '3:3', heard: AUDIENCE_OWN, failed: false })).toBe(
			'stand',
		);
		const newer = { ...AUDIENCE_OWN };
		expect(votedOf(tap('hit'), { question: '3:3', heard: newer, failed: false })).toBe('hit');
	});

	it('shows none before a vote, once the decision is another, or where the vote failed', () => {
		const now = { question: '3:3', heard: AUDIENCE_OWN, failed: false };
		expect(votedOf(null, now)).toBeNull();
		expect(votedOf(tap('hit', '3:2'), now)).toBeNull();
		expect(votedOf(tap('hit', '2:3'), now)).toBeNull();
		expect(votedOf(tap('hit'), { ...now, failed: true })).toBeNull();
	});
});

describe('a vote’s presses', () => {
	const played = readTwentyOneGame({ phase: 'play', view: AUDIENCE_VIEWS.play });
	if (played?.phase !== 'play') throw new Error('play');

	it('send the game’s own hit and stand, for the hand on screen', () => {
		const open = { open: true, deciding: false, voted: null };
		expect(decisionOf(played.view, 'hit', open)).toEqual(twentyOneHit(played.view));
		expect(decisionOf(played.view, 'stand', open)).toEqual(twentyOneStand(played.view));
	});

	it('send the other choice to change a vote, and nothing for the one already shown', () => {
		const voted = { open: true, deciding: false, voted: 'hit' } as const;
		expect(decisionOf(played.view, 'stand', voted)).toEqual(twentyOneStand(played.view));
		expect(decisionOf(played.view, 'hit', voted)).toBeNull();
	});
});

describe('handVoteKeyOf', () => {
	it('finds the room’s last vote where it’s 21’s, on the hand on screen', () => {
		expect(handVoteKeyOf(STOOD, 3)).toBe('3:3');
		expect(handVoteKeyOf({ ...STOOD, key: '3:2' }, 3)).toBe('3:2');
	});

	it('finds none for another hand, another game, a key off shape, or none held', () => {
		expect(handVoteKeyOf(STOOD, 4)).toBeNull();
		expect(handVoteKeyOf({ ...STOOD, key: '13:3' }, 3)).toBeNull();
		expect(handVoteKeyOf({ ...STOOD, game: 'shuffle' }, 3)).toBeNull();
		expect(handVoteKeyOf({ ...STOOD, key: 'v3' }, 3)).toBeNull();
		expect(handVoteKeyOf(null, 3)).toBeNull();
	});
});

describe('voteWordOf', () => {
	it.each(LANGUAGES)('words each option as the buttons do, in %s', (_, t) => {
		expect(voteWordOf(t, 0)).toBe(t('hand.hit'));
		expect(voteWordOf(t, 1)).toBe(t('hand.stand'));
	});

	it('words an option the room doesn’t count under as nothing', () => {
		expect(voteWordOf(translatorOf(en), 2)).toBe('');
	});
});

describe('the member’s vote, over Hit and Stand', () => {
	/** The seat's hand drawn alone, open, as it shows `voted` as the member's vote. */
	const drawMine = (t: GameTranslate<typeof en>, voted: Decision | null): string => {
		const screen = screenOf(audienceOf('play'));
		const play: Play = {
			t,
			kit,
			clock: { now: () => 0 },
			you: screen.you,
			seatOf: (id) => screen.seats.get(id),
			...namesOf(kit, () => screen),
			send() {},
			claimBack: () => () => {},
		};
		const props = {
			play,
			hand: 3,
			mine: { cards: AUDIENCE_OWN.cards, hidden: 0, done: false },
			open: true,
			cheer: null,
			waiting: false,
			restore: placeFocus('x').restore,
			ondecide() {},
			place: null,
			deck: () => undefined,
			audience: true,
			voted,
		};
		return render(MyHand, { props }).body.replace(/<!--.*?-->/gs, '');
	};

	it.each(LANGUAGES)('names the choice voted in the buttons’ words, in %s', (_, t) => {
		for (const choice of ['hit', 'stand'] as const) {
			const html = drawMine(t, choice);
			expect(voteOf(html)).toBe(t('audience.voted', { choice: t(`hand.${choice}`) }));
			expect(actionsOf(html)).toEqual(['hit', 'stand']);
		}
		expect(voteOf(drawMine(t, null))).toBe(t('audience.decide'));
	});
});

describe('the header’s points chip, in the audience', () => {
	/** What the chip reads. */
	const chipOf = (html: string): string =>
		(/<span class="label[^"]*">([\s\S]*?)<\/span>\s*<\/button>/.exec(html)?.[1] ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();

	it('reads “Points” until the seat scores, then the seat’s total', () => {
		const t = translatorOf(en);
		const view = {
			...AUDIENCE_VIEWS.play,
			scores: { ...AUDIENCE_VIEWS.play.scores, [AUDIENCE_SEAT]: 0 },
		};
		expect(chipOf(draw(audienceOf('play', { view }), t))).toBe(kit('kit.scores'));
		expect(chipOf(draw(audienceOf('play'), t))).toBe(kit('kit.point'));
		// In a hand the seat sits out, once it has scored.
		const out = { ...VIEWS.play, scores: { ...VIEWS.play.scores, [AUDIENCE_SEAT]: 2 } };
		expect(chipOf(draw(audienceOf('play', { view: out, own: null }), t))).toBe(
			kit('kit.points', { count: 2 }),
		);
	});
});
