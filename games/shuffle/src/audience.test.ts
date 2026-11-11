// The Zapping for the audience: each round's game gets the room's last vote only where it's that
// round's, under the round game's own name and key, so that no game knows of the match, and none of
// another round's, two rounds of the same game included; between rounds, someone in the audience
// has nothing to press but the rules and everyone's points, and the banner holds the seat's match
// points once it played a round; the standings draw the seat by its crowd.
import type { GameCrowd, GameSnapshot } from '@partydita/game-kit';
import { AUDIENCE_SEAT, type AudienceVote } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { contextOf, DEADLINE, kit, snapshotOf, translatorOf, VIEWS } from './fixtures';
import Game from './Game.svelte';
import { roundIn } from './round';
import { en } from './texts/en';
import { es } from './texts/es';

/** The wheel's spins of the second and third rounds, on the server's clock. */
const SECOND_SPIN = 1_767_225_600_000;
const THIRD_SPIN = SECOND_SPIN + 95_000;

/** The room's audience, whose last closed vote is `last`. */
const crowdOf = (last: AudienceVote | null): GameCrowd => ({
	count: 25,
	top: [{ id: 'p-zoe', name: 'Zoe', points: 3 }],
	last,
});

/** A vote the room keeps under the Zapping: 21's stand on its third card in the third hand. */
const voteIn = (stage: number, spinAt: number): AudienceVote => ({
	game: 'shuffle',
	key: `${stage}@${spinAt}:3:3`,
	counts: [9, 16],
	value: 1,
});

/** The match in its `stage`th round, a round of 21 from the spin at `spinAt`, with `crowd`. */
const roundOf21 = (stage: number, spinAt: number, crowd?: GameCrowd): GameSnapshot => ({
	...snapshotOf('round', {
		roomPhase: 'twenty_one:result',
		view: {
			...VIEWS.round,
			stage,
			spinAt,
			current: { game: 'twenty_one', phase: 'result', deadline: DEADLINE, view: { hand: 3 } },
		},
	}),
	...(crowd === undefined ? {} : { crowd }),
});

/** The room's last vote, as the round's game reads it. */
const lastIn = (match: GameSnapshot): AudienceVote | null | undefined =>
	roundIn(match)?.room.crowd?.last;

describe('the room’s last vote in a round', () => {
	it('is the round’s own, under its game’s name and its own key', () => {
		const crowd = crowdOf(voteIn(2, SECOND_SPIN));
		expect(lastIn(roundOf21(2, SECOND_SPIN, crowd))).toEqual({
			game: 'twenty_one',
			key: '3:3',
			counts: [9, 16],
			value: 1,
		});
	});

	it('is none in another round of the same game, whose own key reads the same', () => {
		expect(lastIn(roundOf21(3, THIRD_SPIN, crowdOf(voteIn(2, SECOND_SPIN))))).toBeNull();
		expect(lastIn(roundOf21(2, SECOND_SPIN, crowdOf(voteIn(3, THIRD_SPIN))))).toBeNull();
		expect(lastIn(roundOf21(3, THIRD_SPIN, crowdOf(voteIn(3, THIRD_SPIN))))?.key).toBe('3:3');
	});

	it('is none in the round that replaced a skipped one, at the same stage', () => {
		expect(lastIn(roundOf21(2, SECOND_SPIN + 2_500, crowdOf(voteIn(2, SECOND_SPIN))))).toBeNull();
	});

	it('is none for a vote kept under any game but the Zapping, and none where the room holds none', () => {
		const own = { ...voteIn(2, SECOND_SPIN), game: 'twenty_one', key: '3:3' };
		expect(lastIn(roundOf21(2, SECOND_SPIN, crowdOf(own)))).toBeNull();
		expect(lastIn(roundOf21(2, SECOND_SPIN, crowdOf(null)))).toBeNull();
	});

	it('keeps the rest of the room’s audience as the match’s, and none where the screen knows none', () => {
		const crowd = crowdOf(voteIn(2, SECOND_SPIN));
		const room = roundIn(roundOf21(3, THIRD_SPIN, crowd))?.room;
		expect(room?.crowd).toMatchObject({ count: crowd.count, top: crowd.top });
		expect(roundIn(roundOf21(2, SECOND_SPIN))?.room.crowd).toBeUndefined();
	});

	it('leaves the match’s own snapshot as it was', () => {
		const crowd = crowdOf(voteIn(2, SECOND_SPIN));
		const match = roundOf21(2, SECOND_SPIN, crowd);
		roundIn(match);
		expect(match.crowd).toBe(crowd);
		expect(crowd.last?.game).toBe('shuffle');
	});
});

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: 'en' | 'es' = 'en'): string =>
	render(Game, {
		props: { context: contextOf(room, translatorOf(language === 'en' ? en : es)) },
	}).body.replace(/<!--.*?-->/g, '');

/** Each button, by its label, or its words. */
const buttonsOf = (html: string): string[] =>
	[...html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)].map(
		([, tag, inside]) =>
			/aria-label="([^"]*)"/.exec(tag ?? '')?.[1] ??
			(inside ?? '')
				.replace(/<[^>]+>/g, ' ')
				.replace(/\s+/g, ' ')
				.trim(),
	);

/** What the points chip reads. */
const chipOf = (html: string): string | undefined =>
	/<button[^>]*class="chip[^"]*"[\s\S]*?<span class="label[^"]*">([^<]*)<\/span>/.exec(html)?.[1];

/** Someone in the audience's screen in `phase`, the match's view changed by `change`. */
const audienceIn = (
	phase: 'spin' | 'standings' | 'game_over',
	change: object = {},
): GameSnapshot => ({
	...snapshotOf(phase, { you: AUDIENCE_SEAT, view: { ...VIEWS[phase], ...change } }),
	inAudience: true,
	crowd: crowdOf(null),
});

/** The match's scores and wins with the seat's after it played a round. */
const seated = (phase: 'spin' | 'standings' | 'game_over') => ({
	scores: { ...VIEWS[phase].scores, [AUDIENCE_SEAT]: 12 },
	wins: { ...VIEWS[phase].wins, [AUDIENCE_SEAT]: 1 },
});

describe('between rounds, for someone in the audience', () => {
	it('offers nothing to press but the rules and everyone’s points, on the wheel, the standings and the podium', () => {
		for (const phase of ['spin', 'standings', 'game_over'] as const) {
			for (const room of [audienceIn(phase), audienceIn(phase, seated(phase))]) {
				expect(buttonsOf(draw(room)).sort(), phase).toEqual(
					[chipOf(draw(room)), kit('kit.rules')].sort(),
				);
			}
		}
	});

	it('holds the seat’s match points in the banner once it played a round, and “Points” before', () => {
		const t = translatorOf(en);
		for (const phase of ['spin', 'standings', 'game_over'] as const) {
			expect(chipOf(draw(audienceIn(phase, seated(phase)))), phase).toBe(
				t('points', { count: 12 }),
			);
			expect(chipOf(draw(audienceIn(phase))), phase).toBe(kit('kit.scores'));
			const none = { ...seated(phase), scores: { ...VIEWS[phase].scores, [AUDIENCE_SEAT]: 0 } };
			expect(chipOf(draw(audienceIn(phase, none))), phase).toBe(kit('kit.scores'));
		}
	});

	it('draws the seat by its crowd in the standings, named as theirs', () => {
		const history = [
			VIEWS.standings.history[0],
			{
				...VIEWS.standings.history[1],
				places: { ...VIEWS.standings.history[1].places, [AUDIENCE_SEAT]: 3 },
				points: { ...VIEWS.standings.history[1].points, [AUDIENCE_SEAT]: 5 },
			},
		];
		const html = draw(audienceIn('standings', { ...seated('standings'), history }));
		const ranked = /<ol class="ranked[^"]*"[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1] ?? '';
		const row = [...ranked.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)]
			.map(([, li]) => li ?? '')
			.find((li) => li.includes(kit('kit.you', { name: kit('scoreboard.audience') })));
		expect(row).toMatch(/<span class="face[\s"][^>]*><span class="crowd[\s"]/);
	});
});
