// The room's audience on a fake game drawn to HTML as every game is, in English and Spanish: someone
// in the audience gets the audience's seat as theirs, named "The audience (you)" in the game's lists
// and points, with the audience's crowd for a face, and the game's wait line; and everyone gets the
// audience's line under a reveal, only for its game and key, and its top under the game's end, only
// where it has anyone. The header's chip reads "Points" in the audience until the seat scores, and a
// host who only watches gets none of the game's own host controls.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { AUDIENCE_SEAT, type AudienceVote, type Character } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameContext, GameCrowd, GameSnapshot } from './context';
import FakeGame from './FakeGame.fixture.svelte';
import { ICONS } from './icons';
import { FORGETFUL } from './memory';
import type { GameTranslate } from './texts';

// What every seat here wears, which none of these draws.
const LOOK: Character = { body: 'pink', accessory: 'none', accent: 'pink' };

/** The fake game's own texts, which only these tests read. */
const TEXTS: Readonly<Record<string, string>> = {
	startLine: 'Find the impostor!',
	tip: 'Vote for who you think it is.',
	next: 'Next round',
	over: 'Ana wins!',
	wait: 'Waiting: the audience gives no clue, it only votes.',
	'phase.vote': 'Vote',
	'phase.reveal': 'Reveal',
	'phase.game_over': 'Game over',
};
const t: GameTranslate<typeof TEXTS> = (key) => TEXTS[key] ?? key;

const ANA = 'p-ana';
const BETO = 'p-beto';

/** Ana and Beto play, with the audience's seat at the table, and their points. */
const VIEW = {
	players: [ANA, BETO, AUDIENCE_SEAT],
	scores: { [ANA]: 3, [BETO]: 1, [AUDIENCE_SEAT]: 2 },
};

/** Beto's screen, who doesn't host, in `phase`, with whatever `extra` changes. */
const roomOf = (phase: string, extra: Partial<GameSnapshot> = {}): GameSnapshot => ({
	phase,
	deadline: null,
	step: 3,
	view: VIEW,
	private: null,
	// A preset's avatar, an icon with no letter in it, so that a row's text is only the list's.
	seats: [
		{ id: ANA, name: 'Ana', avatar: 'p:rocket', character: LOOK, bot: false, away: false },
		{ id: BETO, name: 'Beto', avatar: 'p:rocket', character: LOOK, bot: false, away: false },
	],
	you: BETO,
	host: ANA,
	watching: false,
	started: false,
	live: true,
	...extra,
});

/** The same game, as someone in the audience gets it: the seat as theirs. */
const inAudience = (phase: string, extra: Partial<GameSnapshot> = {}): GameSnapshot =>
	roomOf(phase, { inAudience: true, you: AUDIENCE_SEAT, ...extra });

function contextOf(room: GameSnapshot, locale: Locale): GameContext {
	const fixed = <Value>(value: Value) => ({
		subscribe(run: (value: Value) => void) {
			run(value);
			return () => {};
		},
		state: value,
	});
	return {
		room: fixed(room),
		act: () => new Promise(() => {}),
		clock: { now: () => 0 },
		t,
		kit: translator(locale),
		strip: {
			...fixed({ shown: false, atTable: [] }),
			point() {},
			turn() {},
			react() {},
			moment: () => Promise.resolve(),
		},
		claimBack: () => () => {},
		claimHeight: () => () => {},
		sound: { load() {}, play() {} },
		memory: FORGETFUL,
	};
}

/** The fake game's screen in `locale`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, locale: Locale = 'en'): string =>
	render(FakeGame, { props: { context: contextOf(room, locale) } }).body.replace(/<!--.*?-->/g, '');

const said = (html: string): string =>
	html
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** Each item of the list `className` marks, as it reads, and whether it has the crowd's face. */
const itemsOf = (html: string, className: string): { said: string; crowd: boolean }[] =>
	[
		...(
			new RegExp(`<ol class="${className}[^"]*"[^>]*>([\\s\\S]*?)</ol>`).exec(html)?.[1] ?? ''
		).matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g),
	].map(([, item]) => ({ said: said(item ?? ''), crowd: (item ?? '').includes('class="crowd') }));

/** The crowd's face, the audience's icon, anywhere in `html`. */
const CROWD = `<path d="${ICONS.groups.d}"`;

const crowdOf = (change: Partial<GameCrowd> = {}): GameCrowd => ({
	count: 4,
	top: [
		{ id: 'p-zoe', name: 'Zoe', points: 120 },
		{ id: 'p-yago', name: 'Yago', points: 85 },
		{ id: 'p-xime', name: 'Xime', points: 40 },
	],
	last: null,
	...change,
});

describe('a fake game in the audience', () => {
	it.each(LOCALES)(
		'in %s, gets the seat as the player’s, named “The audience (you)” in its points and its ranking',
		(locale) => {
			const kit = translator(locale);
			const theirs = kit('kit.you', { name: kit('scoreboard.audience') });
			for (const [phase, list] of [
				['vote', 'points'],
				['game_over', 'rows'],
			] as const) {
				const items = itemsOf(draw(inAudience(phase), locale), list);
				expect(
					items.map((item) => item.said),
					phase,
				).toEqual([
					`1. Ana ${kit('kit.points', { count: 3 })}`,
					`2. ${theirs} ${kit('kit.points', { count: 2 })}`,
					`3. Beto ${kit('kit.point')}`,
				]);
				expect(
					items.map((item) => item.crowd),
					phase,
				).toEqual([false, true, false]);
			}
		},
	);

	it('names the seat “(you)” only for someone in the audience, and the crowd its face for everyone', () => {
		const kit = translator('en');
		const items = itemsOf(draw(roomOf('game_over')), 'rows');
		expect(items.map((item) => item.said)).toEqual([
			`1. Ana ${kit('kit.points', { count: 3 })}`,
			`2. ${kit('scoreboard.audience')} ${kit('kit.points', { count: 2 })}`,
			`3. ${kit('kit.you', { name: 'Beto' })} ${kit('kit.point')}`,
		]);
		expect(items.map((item) => item.crowd)).toEqual([false, true, false]);
	});

	it('shows the game’s wait line in a panel, with its hourglass, only to someone in the audience', () => {
		const html = draw(inAudience('vote'));
		expect(html).toMatch(
			new RegExp(
				`<div class="panel[^"]*"><p class="wait[^"]*">[\\s\\S]*?<path d="${ICONS.hourglassTop.d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`,
			),
		);
		expect(said(html)).toContain(TEXTS.wait);
		expect(draw(roomOf('vote'))).not.toContain(TEXTS.wait);
	});
});

describe('the audience’s line under a fake game’s reveal', () => {
	/** The reveal of the vote on `key`, the room's last vote as `last` says. */
	const reveal = (last: AudienceVote | null, key = 'q4', extra: Partial<GameSnapshot> = {}) =>
		roomOf('reveal', { view: { ...VIEW, key }, crowd: crowdOf({ last }), ...extra });
	const LAST: AudienceVote = { game: 'fake', key: 'q4', counts: [5, 16, 3, 1], value: 1 };

	it.each(LOCALES)(
		'in %s, says the seat’s option as the game names it, and its share of the server’s counts',
		(locale) => {
			const html = draw(reveal(LAST), locale);
			expect(said(html)).toContain(
				translator(locale)('kit.audienceLine', { option: 'B', percent: 64 }),
			);
			expect(html).toMatch(
				new RegExp(
					`<p class="line[^"]*">[\\s\\S]*?${CROWD.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
				),
			);
		},
	);

	it('shows the same to someone in the audience', () => {
		expect(said(draw(reveal(LAST, 'q4', { inAudience: true, you: AUDIENCE_SEAT })))).toContain(
			translator('en')('kit.audienceLine', { option: 'B', percent: 64 }),
		);
	});

	it('shows nothing for another key, another game, or while the room holds the vote back', () => {
		for (const room of [
			reveal(LAST, 'q3'),
			reveal({ ...LAST, game: 'quiz' }),
			reveal(null),
			roomOf('reveal', { view: { ...VIEW, key: 'q4' } }),
		]) {
			const html = draw(room);
			expect(html).not.toContain('class="line');
			expect(html).not.toContain(CROWD);
		}
	});

	it('never says who voted', () => {
		const html = draw(reveal(LAST));
		for (const name of ['Zoe', 'Yago', 'Xime']) expect(html).not.toContain(name);
	});
});

describe('the audience’s top under a fake game’s end', () => {
	it.each(LOCALES)(
		'in %s, shows its best three in a panel, with their places and points, after the ranking',
		(locale) => {
			const kit = translator(locale);
			const html = draw(roomOf('game_over', { crowd: crowdOf() }), locale);
			const panel = /<div class="audience[^"]*">([\s\S]*?)<\/ol>/.exec(html)?.[1] ?? '';
			expect(said(panel)).toBe(`${kit('kit.audienceTop')} 1. Zoe 120 2. Yago 85 3. Xime 40`);
			expect(panel).toContain(CROWD);
			expect(html.indexOf('class="rows')).toBeLessThan(html.indexOf('class="audience'));
		},
	);

	it('shows it to someone in the audience too, and as many as the top has', () => {
		const top = [{ id: 'p-zoe', name: 'Zoe', points: 7 }];
		const html = draw(inAudience('game_over', { crowd: crowdOf({ top }) }));
		expect(said(html)).toContain(`${translator('en')('kit.audienceTop')} 1. Zoe 7`);
	});

	it('shows nothing where the top has nobody, or where the screen knows nothing of the audience', () => {
		for (const room of [
			roomOf('game_over', { crowd: crowdOf({ top: [] }) }),
			roomOf('game_over', { crowd: crowdOf({ top: [], count: 0 }) }),
			roomOf('game_over'),
		]) {
			const html = draw(room);
			expect(html).not.toContain('class="audience');
			expect(html).not.toContain(translator('en')('kit.audienceTop'));
		}
	});
});

/** What the header's points chip reads. */
const chipOf = (html: string): string =>
	said(/<span class="label[^"]*">([\s\S]*?)<\/span>\s*<\/button>/.exec(html)?.[1] ?? '');

describe('the header’s points chip, in the audience', () => {
	it.each(LOCALES)('in %s, reads “Points” until the seat scores, then its total', (locale) => {
		const kit = translator(locale);
		const before = { ...VIEW, scores: { ...VIEW.scores, [AUDIENCE_SEAT]: 0 } };
		const sitting = { ...VIEW, scores: { [ANA]: 3, [BETO]: 1 } };
		for (const view of [before, sitting]) {
			expect(chipOf(draw(inAudience('vote', { view }), locale))).toBe(kit('kit.scores'));
		}
		expect(chipOf(draw(inAudience('vote'), locale))).toBe(kit('kit.points', { count: 2 }));
		// In a part the seat sits out, its total still shows once it has scored.
		const out = { ...VIEW, players: [ANA, BETO] };
		expect(chipOf(draw(inAudience('vote', { view: out }), locale))).toBe(
			kit('kit.points', { count: 2 }),
		);
	});

	it('reads a player’s own total, none scored included, and “Points” for one who watches', () => {
		const kit = translator('en');
		const none = { ...VIEW, scores: { ...VIEW.scores, [BETO]: 0 } };
		expect(chipOf(draw(roomOf('vote', { view: none })))).toBe(kit('kit.points', { count: 0 }));
		expect(chipOf(draw(roomOf('vote')))).toBe(kit('kit.point'));
		expect(chipOf(draw(roomOf('vote', { watching: true })))).toBe(kit('kit.scores'));
	});
});

describe('a host who only watches', () => {
	const kit = translator('en');
	const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
	/** Beto's screen as the host, who plays, or only watches as `how` says. */
	const hostOf = (phase: string, how: Partial<GameSnapshot> = {}): string =>
		draw(roomOf(phase, { host: BETO, ...how }));

	it('sees none of the game’s host controls, the podium’s “Back to the lobby” included', () => {
		for (const how of [{ watching: true }, { view: { ...VIEW, players: [ANA, AUDIENCE_SEAT] } }]) {
			const vote = hostOf('vote', how);
			expect(said(vote)).not.toContain(TEXTS.next);
			expect(hostOf('game_over', how)).not.toMatch(back);
			// The room's "End game" stays theirs.
			expect(vote).toContain(kit('kit.endGame'));
		}
	});

	it('sees them all once seated', () => {
		const vote = hostOf('vote');
		expect(said(vote)).toContain(TEXTS.next);
		expect(vote).toContain(kit('kit.endGame'));
		expect(hostOf('game_over')).toMatch(back);
		expect(said(draw(roomOf('vote')))).not.toContain(TEXTS.next);
	});
});
