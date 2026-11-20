// The card after a game drawn to HTML over a sequence of the room's messages faked: each part only
// where the news says so, with the server's numbers as they came; the border marked for a level up,
// and not otherwise, with confetti only then and never with less motion; its close button, which nothing
// focuses by itself; and the status a screen reader hears, there while it's closed too.
import { translator, type Locale, type RoomSnapshot } from '@partydita/core';
import type {
	ProgressMessage,
	RoomEvent,
	RoomPlayer,
	RoomView,
	ServerMessage,
} from '@partydita/protocol';
import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AfterGameCard from './AfterGameCard.svelte';
import { heardIn, NO_NEWS, withNews, type AfterGameNews } from './afterGameNews';

const i18nIn = (locale: Locale) => ({ t: translator(locale) });

const LUNA = 'p-luna';

const member = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 3,
});

const VIEW: RoomView = {
	id: 'a3f9'.repeat(16),
	code: 'KMRT',
	seq: 4,
	step: 4,
	hostId: LUNA,
	players: [
		member('p-ana', 'Ana'),
		member(LUNA, 'Luna'),
		member('p-beto', 'Beto'),
		member('p-caro', 'Caro'),
	],
	contentLocale: 'en',
	selectedGame: null,
	game: null,
	lastResult: null,
	session: { played: 1, since: null, awardsFrom: 5 },
	audience: {
		top: [],
		last: null,
		invite: null,
		first: false,
		count: 0,
		hands: [],
		seats: 0,
		hostPicks: false,
	},
};

const ROOM: RoomSnapshot = { you: LUNA, seq: 4, view: VIEW, private: null, online: [LUNA] };

const XP: ProgressMessage = {
	t: 'progress',
	game: 'quiz',
	xp: 12,
	levelFrom: 7,
	level: 7,
	into: 27,
	needed: 120,
	unlocked: [],
};

const levelUps = (...ups: [string, number][]): ServerMessage => ({
	t: 'fx',
	cid: null,
	by: null,
	events: ups.map(([id, level]): RoomEvent => ({ type: 'level_up', data: { id, level } })),
});

/** The card's news after each of `messages`, as the room brings them in turn. */
function newsAfter(...messages: ServerMessage[]): AfterGameNews {
	let news = NO_NEWS;
	for (const message of messages) {
		for (const heard of heardIn(message, ROOM)) {
			if (heard.kind !== 'start') news = withNews(news, heard);
		}
	}
	return news;
}

function draw(
	news: AfterGameNews | null,
	props: Partial<ComponentProps<typeof AfterGameCard>> = {},
	locale: Locale = 'en',
): string {
	return render(AfterGameCard, {
		props: { i18n: i18nIn(locale), news, guest: false, onClose() {}, ...props },
	}).body.replace(/<!--.*?-->/gs, '');
}

/** The words on the card, in order, each element's own text on a line. */
const words = (html: string): string[] =>
	(/<div class="words[^"]*" role="status">([\s\S]*)<\/div>/.exec(html)?.[1] ?? '')
		.replace(/<[^>]+>/g, '\n')
		.split('\n')
		.map((line) => line.replace(/\s+/g, ' ').trim())
		.filter((line) => line !== '');

/** The card's classes, which pick its border. */
const cardClasses = (html: string): string[] =>
	/class="(card(?:\s[^"]*)?)"/.exec(html)?.[1]?.split(/\s+/) ?? [];

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('the card after a game', () => {
	it('shows XP alone: the XP and the bar from the server’s numbers, on the plain border', () => {
		const html = draw(newsAfter(XP));
		expect(words(html)).toEqual(['+12 XP', '27/120 XP · 93 XP to level 8']);
		expect(cardClasses(html)).not.toContain('up');
		expect(html).not.toContain('<canvas');
	});

	it('shows a level up with a new rank and two achievements, under confetti on the level up’s border', () => {
		const html = draw(
			newsAfter({
				...XP,
				xp: 62,
				levelFrom: 4,
				level: 5,
				into: 6,
				unlocked: ['detective', 'first_game'],
			}),
		);
		expect(words(html)).toEqual([
			'+62 XP',
			'You reached level 5!',
			'New rank: Silver! Your photo gets a new frame.',
			'6/120 XP · 114 XP to level 6',
			'Achievement: Detective',
			'Achievement: First game',
		]);
		expect(cardClasses(html)).toContain('up');
		expect(html).toContain('<canvas class="confetti');
	});

	it('shows the Daily Trivia’s part and becoming a founder only where the server says so', () => {
		expect(
			words(draw(newsAfter({ ...XP, levelFrom: 4, level: 5, founder: true, daily: 6, into: 6 }))),
		).toEqual([
			'+12 XP',
			'You reached level 5!',
			'×2 for the Daily Trivia: +6 XP',
			'New rank: Silver! Your photo gets a new frame.',
			'You’re a Founder now!',
			'6/120 XP · 114 XP to level 6',
		]);
	});

	it('tells a guest who could keep it how, and nobody else', () => {
		const guest =
			'As a guest, this stays on this device only. Keep it by signing in from your profile.';
		expect(words(draw(newsAfter(XP), { guest: true }))).toContain(guest);
		expect(words(draw(newsAfter(XP)))).not.toContain(guest);
		// Nothing of the player's own: nothing to keep.
		expect(words(draw(newsAfter(levelUps(['p-beto', 8])), { guest: true }))).not.toContain(guest);
	});

	it('shows others’ level ups alone, in white, the player’s own and one gone left out', () => {
		const html = draw(newsAfter(levelUps(['p-ana', 6], [LUNA, 8], ['p-gone', 2], ['p-beto', 8])));
		expect(words(html)).toEqual(['Ana and Beto leveled up']);
		expect(html).not.toContain('<hr');
		expect(html).toMatch(/class="card open svelte-[\w-]+"/);
	});

	it('shows others’ level ups under the player’s own news, past a line', () => {
		const html = draw(newsAfter(XP, levelUps(['p-beto', 8]), levelUps(['p-caro', 4])));
		expect(words(html)).toEqual([
			'+12 XP',
			'27/120 XP · 93 XP to level 8',
			'Beto and Caro leveled up',
		]);
		expect(html).toContain('<hr');
		expect(html).toMatch(/class="card open mine svelte-[\w-]+"/);
	});

	it('says it all from the Spanish texts', () => {
		const t = translator('es');
		const html = draw(
			newsAfter(
				{ ...XP, levelFrom: 4, level: 5, into: 6, unlocked: ['detective'] },
				levelUps(['p-beto', 8]),
			),
			{ guest: true },
			'es',
		);
		expect(words(html)).toEqual([
			t('afterGame.xp', { xp: 12 }),
			t('afterGame.levelUp', { level: 5 }),
			t('afterGame.newRank', { rank: t('profile.rank.silver') }),
			`${t('profile.xp', { into: 6, needed: 120 })} · ${t('profile.xpToNext', { left: 114, level: 6 })}`,
			t('afterGame.guest'),
			t('afterGame.achievement', { name: t('achievements.detective.name') }),
			t('afterGame.otherLevelUp', { name: 'Beto', level: 8 }),
		]);
		expect(html).toContain(`aria-label="${t('afterGame.close')}"`);
	});

	it('throws no confetti with less motion', () => {
		vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
		const html = draw(newsAfter({ ...XP, levelFrom: 4, level: 5, into: 6 }));
		expect(words(html)).toContain('You reached level 5!');
		expect(html).not.toContain('<canvas');
	});

	it('takes a press anywhere, and has one close button, which nothing focuses by itself', () => {
		const html = draw(newsAfter(XP));
		// Under the words, the whole card, which screen readers and the focus pass by.
		expect(html).toMatch(/<div class="press svelte-[\w-]+" aria-hidden="true"><\/div>/);
		expect(html.indexOf('class="press')).toBeLessThan(html.indexOf('role="status"'));
		expect(html.match(/<button/g)).toHaveLength(1);
		expect(html).toMatch(/<button type="button" class="close svelte-[\w-]+" aria-label="Close">/);
		expect(html).not.toMatch(/autofocus|tabindex/);
	});

	it('keeps its status with nothing in it while closed, and nothing to press', () => {
		const html = draw(null);
		expect(html).toMatch(/<div class="words svelte-[\w-]+" role="status">\s*<\/div>/);
		expect(html).not.toContain('<button');
		expect(html).toMatch(/class="card svelte-[\w-]+"/);
	});
});
