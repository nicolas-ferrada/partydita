// "Your profile" drawn to HTML from faked profiles, in English and Spanish, the Spanish built from
// its locale file's keys: every number as the server sent it, none added up or worked out here; the
// founder's badge, or how far from being one while the server still makes founders; the way to the
// community, which from the silver rank up, and for a founder, shows off the rank; the beta's
// notice for everyone then; a guest's notice, with the sign-in buttons where the platform has them;
// what a new player sees; each section, each recent game with when and where, in yellow for a win;
// the achievements behind a row that says how many are unlocked, and the Shop behind one that says
// what the character is, right under the head; who the player played with, their faces without a
// ring; loading and failing; and each part that takes the focus, so that Tab and a controller's
// d-pad bring it into view.
import { LOCALES, translator, type Locale, type Session } from '@partydita/core';
import {
	ACHIEVEMENTS,
	FOUNDERS_LEVEL,
	RANKS,
	SESSION_RENEWABLE_DAYS,
	type MyProfile,
	type PublicUser,
} from '@partydita/protocol';
import { provideLevels, type I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it } from 'vitest';
import {
	characterLine,
	FACE_NAMES,
	NECK_NAMES,
	PATTERN_NAMES,
	startingCharacter,
} from '../characterChoices';
import { COMMUNITY_INVITE } from '../communityLinks';
import { gameNameOf, GAMES } from '../gameHost/registry';
import { DISCORD_SYMBOL } from '../marks/marks';
import ProfileView from './ProfileView.svelte';

const i18nIn = (locale: Locale): I18n => ({
	locale,
	offered: LOCALES,
	t: translator(locale),
	setLocale() {},
});

const unexpected = (): never => {
	throw new Error('drawing the profile sends nothing');
};
/** A session that drawing the profile never uses. */
const SESSION: Pick<Session, 'send' | 'replaceWith'> = {
	send: unexpected,
	replaceWith: unexpected,
};

/** The account's shop, as its store keeps it: none, and nothing bought from it here. */
const NO_SHOP = {
	subscribe(run: (state: { shop: undefined; refused: false }) => void) {
		run({ shop: undefined, refused: false });
		return () => {};
	},
	replace() {},
	buy: unexpected,
};

/** A moment on the device's own clock, in milliseconds since the epoch. */
const at = (day: number, hour: number, minute: number): number =>
	new Date(2026, 10, day, hour, minute).getTime();
const NOW = at(10, 23, 40);

const LUNA: PublicUser = {
	id: 'p-luna',
	name: 'Luna',
	kind: 'user',
	avatar: null,
	character: null,
	level: 4,
};
const GUEST: PublicUser = { ...LUNA, kind: 'guest' };

/**
 * Luna's profile with every section. Her totals aren't the sum of her games', as a retired game
 * still counts toward them, so a total worked out here would show.
 */
const FULL: MyProfile = {
	user: LUNA,
	level: { xp: 140, level: 4, into: 17, needed: 75 },
	founder: false,
	foundersOpen: true,
	played: 23,
	won: 6,
	favorite: 'quiz',
	games: [
		{ game: 'quiz', played: 9, won: 2, best: 2710 },
		{ game: 'impostor', played: 1, won: 1, best: 40 },
		{ game: 'newer_game', played: 3, won: 0, best: 5 },
	],
	achievements: ACHIEVEMENTS.map(({ id, goal }, index) => ({
		id,
		done: index < 2,
		progress: index < 2 ? goal : 0,
		goal,
	})),
	recent: [
		{ game: 'quiz', endedAt: at(10, 21, 5), place: 1, won: true, players: 4 },
		{ game: 'impostor', endedAt: at(9, 22, 30), place: null, won: false, players: 4 },
		{ game: 'newer_game', endedAt: at(2, 19, 0), place: 2, won: false, players: 3 },
	],
	playedWith: [
		{ id: 'p-sol', name: 'Sol', avatar: 'p:bee', games: 12 },
		{ id: 'p-caro', name: 'Caro', avatar: null, games: 1 },
	],
};

/** A player who hasn't played yet. */
const NEW: MyProfile = {
	...FULL,
	level: { xp: 0, level: 1, into: 0, needed: 30 },
	played: 0,
	won: 0,
	favorite: null,
	games: [],
	achievements: ACHIEVEMENTS.map(({ id, goal }) => ({ id, done: false, progress: 0, goal })),
	recent: [],
	playedWith: [],
};

const FOUNDER: MyProfile = { ...FULL, level: { ...FULL.level, level: 6 }, founder: true };

interface Drawn {
	readonly profile?: MyProfile;
	readonly player?: PublicUser;
	readonly locale?: Locale;
	readonly signIn?: boolean;
	readonly failure?: boolean;
	readonly live?: boolean;
}

function draw({
	profile = FULL,
	player = LUNA,
	locale = 'en',
	signIn = false,
	failure = false,
	live = false,
}: Drawn = {}): string {
	return render(ProfileView, {
		props: {
			i18n: i18nIn(locale),
			session: SESSION,
			games: GAMES,
			player,
			threeD: false,
			profile: failure ? undefined : profile,
			now: NOW,
			failure: failure ? { kind: 'note', text: 'failure.offline', retry: true } : undefined,
			onRetry() {},
			onEdit() {},
			signInWith: signIn ? async () => ({ kind: 'leaving' }) as const : undefined,
			onMaintenance() {},
			live,
			links: { invite: COMMUNITY_INVITE, open: undefined },
			claimBack: () => () => {},
			onStep() {},
			onTry: unexpected,
			onPlay: unexpected,
			shop: NO_SHOP,
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

/** The text the page shows, its tags and spacing taken out. */
const textOf = (html: string): string =>
	html
		.replace(/<[^>]*>/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&#39;/g, "'")
		.replace(/\s+/g, ' ')
		.trim();

/** What the element with `name` among its classes holds, as text. */
const classText = (html: string, name: string): string[] =>
	[...html.matchAll(new RegExp(`class="${name}(?:\\s[^"]*)?"[^>]*>([\\s\\S]*?)</`, 'g'))].map(
		([, inner = '']) => textOf(inner),
	);

/** The way to the community, a row that's a link: where it leads, its title and the line under it. */
const communityLinkOf = (html: string) => {
	const link = /<a class="row[^"]*" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(html);
	return (
		link && {
			href: link[1],
			text: classText(link[2] ?? '', 'title')[0],
			hint: classText(link[2] ?? '', 'detail')[0],
			// Discord's own symbol before its words, which a screen reader skips.
			symbol: (link[2] ?? '').includes(`src="${DISCORD_SYMBOL}" alt=""`),
		}
	);
};

/** The row that opens the achievements, a button: its title and the line under it, or nothing. */
const achievementsRowOf = (html: string) => {
	const row = /<button[^>]*id="[^"]*-achievements"[^>]*>([\s\S]*?)<\/button>/.exec(html);
	return (
		row && {
			title: classText(row[1] ?? '', 'title')[0],
			detail: classText(row[1] ?? '', 'detail')[0],
		}
	);
};

/** The row that opens the Shop, a button: its title and the line under it, or nothing. */
const shopRowOf = (html: string) => {
	const row = /<button[^>]*id="[^"]*-shop"[^>]*>([\s\S]*?)<\/button>/.exec(html);
	return (
		row && {
			title: classText(row[1] ?? '', 'title')[0],
			detail: classText(row[1] ?? '', 'detail')[0],
		}
	);
};

/** Each game's row under "By game": its name and its line. */
const gameRows = (html: string) =>
	[...html.matchAll(/<li class="game[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].map(([, row = '']) => ({
		title: classText(row, 'title')[0],
		line: classText(row, 'line')[0],
	}));

/** Each recent game's row: its words, and whether its place is in yellow. */
const recentRows = (html: string) =>
	[...html.matchAll(/<li class="recent[^"]*"[^>]*>([\s\S]*?)<\/li>/g)].map(([, row = '']) => ({
		title: classText(row, 'title')[0],
		when: classText(row, 'when')[0],
		place: classText(row, 'place')[0],
		won: /class="place[^"]*\bwon\b/.test(row),
	}));

afterEach(() => provideLevels(undefined));

describe.each(LOCALES)('“Your profile”, in %s', (locale) => {
	const t = translator(locale);
	const name = (id: string) => gameNameOf(GAMES, id)?.[locale];

	it('shows the server’s numbers as they came, none added up here', () => {
		const html = draw({ locale });
		const text = textOf(html);
		expect(text).toContain(t('profile.level', { level: 4, rank: t('profile.rank.bronze') }));
		expect(text).toContain(
			`${t('profile.xp', { into: 17, needed: 75 })} · ${t('profile.games', { count: 23 })} · ${t('profile.won', { count: 6 })}`,
		);
		expect(gameRows(html).map(({ title }) => title)).toEqual([
			name('quiz'),
			name('impostor'),
			t('profile.anotherGame'),
		]);
		expect(gameRows(html).map(({ line }) => line)).toContain(
			`${t('profile.played', { count: 9 })} · ${t('profile.won', { count: 2 })} · ${t('profile.best', { points: 2710 })}`,
		);
		expect(achievementsRowOf(html)).toEqual({
			title: t('achievements.label'),
			detail: t('achievements.count', { done: 2, total: ACHIEVEMENTS.length }),
		});
	});

	it('keeps the achievements behind their row, none of them shown in the profile', () => {
		const text = textOf(draw({ locale }));
		for (const { id } of ACHIEVEMENTS) expect(text).not.toContain(t(`achievements.${id}.name`));
		expect(text).not.toContain(t('achievements.group.pack'));
		// Right under the head, before the character's row, the way to the community and the numbers.
		const label = t('achievements.label');
		expect(text.indexOf(label)).toBeGreaterThan(text.indexOf('Luna'));
		expect(text.indexOf(label)).toBeLessThan(text.indexOf(t('shop.title')));
		expect(text.indexOf(label)).toBeLessThan(text.indexOf(t('community.join')));
		expect(text.indexOf(label)).toBeLessThan(text.indexOf(t('profile.byGame')));
	});

	it('opens the Shop from a row of its own, which says what the character is, for an account and a guest', () => {
		const line = characterLine({ t }, startingCharacter(LUNA), false);
		for (const player of [LUNA, GUEST]) {
			const html = draw({ locale, player });
			expect(shopRowOf(html)).toEqual({ title: t('shop.title'), detail: line });
			// Beside the achievements' row, before the way to the account and the numbers.
			const text = textOf(html);
			const title = t('shop.title');
			expect(text.indexOf(title)).toBeGreaterThan(text.indexOf(t('achievements.label')));
			expect(text.indexOf(title)).toBeLessThan(text.indexOf(t('profile.edit')));
			expect(text.indexOf(title)).toBeLessThan(text.indexOf(t('profile.byGame')));
		}
		// A character the player picked, as the session has it.
		const crowned = draw({ locale, player: { ...LUNA, character: 'lilac.crown.yellow' } });
		expect(shopRowOf(crowned)?.detail).toBe(
			characterLine({ t }, { body: 'lilac', accessory: 'crown', accent: 'yellow' }, false),
		);
		// One that wears every slot says each.
		const key = 'lilac.crown.yellow.face=nose.neck=poncho.pattern=stripes';
		const dressed = draw({ locale, player: { ...LUNA, character: key } });
		const slots = { face: 'nose', neck: 'poncho', pattern: 'stripes' } as const;
		expect(shopRowOf(dressed)?.detail).toBe(
			characterLine(
				{ t },
				{ body: 'lilac', accessory: 'crown', accent: 'yellow', ...slots },
				false,
			),
		);
		for (const name of [FACE_NAMES.nose, NECK_NAMES.poncho, PATTERN_NAMES.stripes]) {
			expect(shopRowOf(dressed)?.detail).toContain(t(name));
		}
	});

	it('shows how far from a founder a player who isn’t one is, while the server makes founders', () => {
		const progress = t('profile.founderProgress', { level: 4, goal: FOUNDERS_LEVEL });
		expect(textOf(draw({ locale }))).toContain(progress);
		expect(textOf(draw({ locale }))).not.toContain(
			t('profile.founderMeans', { level: FOUNDERS_LEVEL }),
		);
		const closed = textOf(draw({ locale, profile: { ...FULL, foundersOpen: false } }));
		expect(closed).not.toContain(t('profile.founderProgress', { level: 4, goal: FOUNDERS_LEVEL }));
	});

	it('shows a founder their badge, and never how far they are', () => {
		const text = textOf(draw({ locale, profile: FOUNDER }));
		expect(text).toContain(t('profile.founder'));
		expect(text).toContain(t('profile.founderMeans', { level: FOUNDERS_LEVEL }));
		expect(text).not.toContain(
			t('profile.founderProgress', { level: FOUNDERS_LEVEL, goal: FOUNDERS_LEVEL }),
		);
	});

	it('links the community plainly under the silver rank, and from it up shows off the rank', () => {
		const silver: MyProfile = { ...FULL, level: { ...FULL.level, level: RANKS[1].from } };
		const cases = [
			{ profile: FULL, label: t('community.join'), hint: undefined },
			{ profile: silver, label: t('community.rank'), hint: t('community.rankHint') },
			{ profile: FOUNDER, label: t('community.rank'), hint: t('community.founderHint') },
		];
		for (const { profile, label, hint } of cases) {
			const html = draw({ locale, profile });
			const link = communityLinkOf(html);
			expect(link?.href).toBe(COMMUNITY_INVITE);
			expect(link?.text).toBe(label);
			expect(link?.hint).toBe(hint);
			expect(link?.symbol).toBe(true);
			// Under the head, before the way to the account.
			const text = textOf(html);
			expect(text.indexOf(label)).toBeGreaterThan(text.indexOf('Luna'));
			expect(text.indexOf(label)).toBeLessThan(text.indexOf(t('profile.edit')));
		}
	});

	it('shows the beta’s notice to everyone while the server makes founders, and to nobody after', () => {
		const notice = t('profile.beta', { level: FOUNDERS_LEVEL });
		expect(textOf(draw({ locale }))).toContain(notice);
		expect(textOf(draw({ locale, profile: FOUNDER }))).toContain(notice);
		expect(textOf(draw({ locale, player: GUEST }))).toContain(notice);
		expect(textOf(draw({ locale, profile: { ...FULL, foundersOpen: false } }))).not.toContain(
			notice,
		);
		expect(textOf(draw({ locale, profile: { ...FOUNDER, foundersOpen: false } }))).not.toContain(
			notice,
		);
	});

	it('shows a guest what that means, with the sign-in buttons where the platform has them', () => {
		const why = t('profile.guestWhy', { days: SESSION_RENEWABLE_DAYS });
		const discord = t('account.signInWith', { provider: t('provider.discord') });
		const google = t('account.signInWith', { provider: t('provider.google') });
		const withButtons = textOf(draw({ locale, player: GUEST, signIn: true }));
		expect(withButtons).toContain(t('profile.guest'));
		expect(withButtons).toContain(t('profile.guestTitle'));
		expect(withButtons).toContain(why);
		expect(withButtons).toContain(discord);
		expect(withButtons).toContain(google);
		// Before the numbers.
		expect(withButtons.indexOf(why)).toBeLessThan(withButtons.indexOf(t('profile.byGame')));
		const without = textOf(draw({ locale, player: GUEST }));
		expect(without).toContain(why);
		expect(without).not.toContain(discord);
		const account = textOf(draw({ locale, signIn: true }));
		expect(account).not.toContain(t('profile.guestTitle'));
		expect(account).not.toContain(t('profile.guest'));
		expect(account).not.toContain(discord);
	});

	it('shows a new player what it will show, and no sections of games they haven’t played', () => {
		const html = draw({ locale, profile: NEW });
		const text = textOf(html);
		expect(text).toContain(t('profile.empty'));
		expect(achievementsRowOf(html)?.detail).toBe(
			t('achievements.count', { done: 0, total: ACHIEVEMENTS.length }),
		);
		expect(text).not.toContain(t('profile.byGame'));
		expect(text).not.toContain(t('profile.playedWith'));
		expect(text).not.toContain(t('profile.recent'));
		expect(textOf(draw({ locale }))).not.toContain(t('profile.empty'));
	});

	it('shows each recent game with when it ended and the place, in yellow for a win', () => {
		expect(recentRows(draw({ locale }))).toEqual([
			{
				title: name('quiz'),
				when: t('profile.today', { time: '21:05' }),
				place: t('profile.place', { place: 1, players: 4 }),
				won: true,
			},
			{
				title: name('impostor'),
				when: t('profile.yesterday', { time: '22:30' }),
				place: t('profile.noPlace', { players: 4 }),
				won: false,
			},
			{
				title: t('profile.anotherGame'),
				when: new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(
					at(2, 19, 0),
				),
				place: t('profile.place', { place: 2, players: 3 }),
				won: false,
			},
		]);
	});

	it('shows who the player played with and how many games, as screen readers hear them too', () => {
		const html = draw({ locale });
		const text = textOf(html);
		expect(text).toContain(t('profile.playedWith'));
		expect(text).toContain(`Sol ${t('profile.games', { count: 12 })}`);
		expect(text).toContain(`Caro ${t('profile.gamesOne')}`);
	});

	it('hides who the player played with while they’re live in their room, and shows it after', () => {
		const live = textOf(draw({ locale, live: true }));
		expect(live).not.toContain(t('profile.playedWith'));
		expect(live).not.toContain(`Sol ${t('profile.games', { count: 12 })}`);
		// The rest stays: the games, the achievements and the recent games.
		expect(live).toContain(t('profile.byGame'));
		expect(live).toContain(t('profile.recent'));

		expect(textOf(draw({ locale, live: false }))).toContain(t('profile.playedWith'));
	});

	it('says why the profile didn’t come, with “Try again”', () => {
		const failed = textOf(draw({ locale, failure: true }));
		expect(failed).toContain(t('failure.offline'));
		expect(failed).toContain(t('failure.retry'));
		expect(failed).not.toContain(t('profile.loading'));
		expect(failed).not.toContain(t('profile.byGame'));
	});
});

describe('“Your profile”, while it loads', () => {
	it('shows the player and the way to their account, and says it’s loading', () => {
		const html = render(ProfileView, {
			props: {
				i18n: i18nIn('en'),
				session: SESSION,
				games: GAMES,
				player: GUEST,
				threeD: false,
				profile: undefined,
				now: NOW,
				failure: undefined,
				onRetry() {},
				onEdit() {},
				signInWith: undefined,
				onMaintenance() {},
				links: { invite: COMMUNITY_INVITE, open: undefined },
				claimBack: () => () => {},
				onStep() {},
				onTry: unexpected,
				onPlay: unexpected,
				shop: NO_SHOP,
			},
		}).body;
		const text = textOf(html);
		const t = translator('en');
		expect(communityLinkOf(html)?.text).toBe(t('community.join'));
		expect(text).toContain('Luna');
		expect(text).toContain(t('profile.guest'));
		expect(text).toContain(t('profile.edit'));
		expect(text).toContain(t('profile.guestTitle'));
		expect(text).toContain(t('profile.loading'));
		expect(achievementsRowOf(html)).toBeNull();
		// The Shop needs no profile: the session says the character.
		expect(shopRowOf(html)?.title).toBe(t('shop.title'));
	});
});

describe('“Your profile” as it shows where its frame’s shape stood', () => {
	it('draws the profile there as one whole, none of its parts waiting or fading in on its own', () => {
		const t = translator('en');
		for (const player of [LUNA, GUEST]) {
			const html = draw({ player });
			// No part's own shape, nor a part of its own coming in where one stood.
			expect(html, player.kind).not.toMatch(/class="shape[\s"]/);
			expect(html, player.kind).not.toMatch(/class="came[\s"]/);
			expect(textOf(html), player.kind).not.toContain(t('profile.loading'));
			// Every part is there at once: the head's numbers, the achievements' row, the games.
			expect(textOf(html), player.kind).toContain(t('profile.byGame'));
			expect(achievementsRowOf(html)?.title, player.kind).toBe(t('achievements.label'));
			expect(html, player.kind).toMatch(/class="xp[\s"]/);
		}
	});
});

describe('“Your profile”’s faces', () => {
	it('frames the player by their rank, and the ones they played with not', () => {
		provideLevels({
			subscribe(run) {
				run(
					new Map([
						['p-luna', 12],
						['p-sol', 20],
						['p-caro', 7],
					]),
				);
				return () => {};
			},
		});
		const avatars = [...draw().matchAll(/<span class="avatar[^"]*"[^>]*style="([^"]*)"/g)].map(
			([, style = '']) => ({
				size: /--size: (\d+)px/.exec(style)?.[1],
				ring: style.includes('--ring:'),
			}),
		);
		expect(avatars).toEqual([
			{ size: '64', ring: true },
			{ size: '32', ring: false },
			{ size: '32', ring: false },
		]);
	});
});

describe('“Your profile”’s parts the d-pad reaches', () => {
	it('lets each section and each recent game take the focus, and the two rows are buttons', () => {
		const html = draw();
		const focusable = [...html.matchAll(/<(\w+)([^>]*)\stabindex="0"/g)].map(
			([, tag = '', attributes = '']) => `${tag}.${/class="([^"\s]*)/.exec(attributes)?.[1]}`,
		);
		expect(focusable).toEqual([
			'section.part',
			'section.part',
			'li.recent',
			'li.recent',
			'li.recent',
		]);
		expect(achievementsRowOf(html)).not.toBeNull();
		expect(shopRowOf(html)).not.toBeNull();
		const empty = [
			...draw({ profile: NEW }).matchAll(/<(\w+)[^>]*class="([^"\s]*)[^"]*"[^>]*tabindex="0"/g),
		];
		expect(empty.map(([, tag, name]) => `${tag}.${name}`)).toContain('p.card');
		const guest = draw({ player: GUEST });
		expect(guest).toMatch(/class="notice reach[^"]*" tabindex="0"/);
	});
});
