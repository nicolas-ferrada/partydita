// The room's panel drawn to HTML, in a lobby: the player's own row and another person's
// open a dialog, and a bot's doesn't; on each row, the member's avatar with their rank's ring, their
// name, the host's crown, and under it in words what they are and how they are, as the plaza has
// them, and at its end their level, in short and in words for screen readers, in every language the
// app ships, none for a bot or for one whose level the room doesn't know; while anyone streams, the
// live chip on the streamer's row, with its words for screen readers; and to a player in the room's
// audience, who's in it with nothing to open. And the community: its link, and the link that adds
// Partydita to a server after a game, at the panel's foot, and the community's cards, one at a
// time, by the room's moment, never closed ones nor in another room than the first, and none in the
// audience or while a game runs. And "Invite", with the room's QR code's round button after it,
// wherever the platform invites, which opens a dialog; alone where it goes to the player's own room
// from a public room, out of reach while that room comes. And the Daily Trivia's card while the room
// waits for players, in the community's place until today's play is finished, and once it is, only
// where the community's doesn't show; never in the audience, while a game runs, or where the server
// has none. And "Join with a code", the field for another room's code with "Join", over the
// community's links, in the audience too but never at a door, which says why a code took the player
// nowhere under it, and that its room is on its way.
import {
	LOCALES,
	translator,
	UNAVAILABLE,
	type InviteOutcome,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import {
	ROOM_CODE_LENGTH,
	type RoomAudience,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import { provideLevels, type I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCommunityCards, type CommunityCards } from './communityCards';
import { COMMUNITY_INVITE, installLink } from './communityLinks';
import { statusAfter, type DailyCard } from './daily/dailyStatus';
import { HALFWAY, RESULT, TODAY } from './daily/fixtures';
import { GAMES } from './gameHost/registry';
import { DISCORD_SYMBOL } from './marks/marks';
import type { InviteWay } from './publicInvite';
import type { WaysState } from './publicWays';
import type { MoveState } from './roomMove';
import RoomPanel from './RoomPanel.svelte';
import type { Roster } from './roster';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const BOT = '@bot:1';
const BETO = 'p-beto';
/** The server's clock as the panel reads it. */
const NOW = Date.UTC(2026, 10, 10, 20);

/** Discord's link that adds the app to a server, for a build with its Discord app. */
const INSTALL = installLink('1290000000000000001');

/** The level's chip, plain, its scoped class after its own. */
const LEVEL = /class="chip svelte-[^"]*"/;
/** The live chip, by its live form. */
const LIVE = /class="chip live[\s"]/;
/** The team's chip, by its team form. */
const TEAM = /class="chip team[\s"]/;

const player = (id: string, name: string, extra: Partial<RoomPlayer> = {}): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
	...extra,
});

/**
 * Luna's room in its lobby: Luna at level 7, Sol whose level it doesn't know, and a bot; those in
 * `live` streaming.
 */
function room(live: readonly string[] = []): RoomSnapshot {
	const streaming = (id: string) => (live.includes(id) ? { live: true as const } : {});
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: LUNA,
		contentLocale: 'en',
		players: [
			player(LUNA, 'Luna', { level: 7, ...streaming(LUNA) }),
			player(SOL, 'Sol', { level: null, ...streaming(SOL) }),
			player(BOT, 'Pixel', { platform: 'bot', level: null }),
		],
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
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
		bots: { max: 3, seats: 1, humansOnly: [] },
	};
	return { you: LUNA, seq: 7, view, private: null, online: [LUNA, SOL] };
}

/** A store that holds `value`, as the panel reads each of its own. */
const holding = <Value>(value: Value) => ({
	subscribe(run: (value: Value) => void) {
		run(value);
		return () => {};
	},
});

/** Where the ways out of a public room stand, as the panel's own tests have it: in none. */
const NO_WAYS: WaysState = { streaming: false };

/** The panel as HTML, with the stay where `state` says, and no comments. */
function panelIn(
	locale: Locale,
	state: RoomConnectionState,
	{
		onWatch,
		cards = createCommunityCards(UNAVAILABLE),
		installs = true,
		invite,
		copyLink,
		daily = { kind: 'unknown' },
		roster = [],
		move = { kind: 'idle' },
		toMine = { kind: 'here' },
	}: {
		readonly onWatch?: (() => void) | undefined;
		readonly cards?: CommunityCards;
		/** Whether the build knows its Discord app, which the link that adds it to a server needs. */
		readonly installs?: boolean;
		readonly invite?: (code: string) => Promise<InviteOutcome>;
		/** Copies the room's link alone, where the platform invites by it. */
		readonly copyLink?: (code: string) => Promise<boolean>;
		/** Today's Daily Trivia, as the server last said it. */
		readonly daily?: DailyCard;
		/** Who the plaza has, and at which table. */
		readonly roster?: Roster;
		/** Where a code typed for another room stands. */
		readonly move?: MoveState;
		/** How "Invite" goes from the room: to it, unless a public room's goes to the own room. */
		readonly toMine?: InviteWay;
	} = {},
): string {
	const clock = { now: () => NOW };
	const connection = { ...holding(state), state, clock } as unknown as RoomConnection;
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(RoomPanel, {
		props: {
			i18n,
			room: { roomId: 'room-8c1f2e', code: 'QX7P' },
			connection,
			games: GAMES,
			invite,
			copyLink,
			publicInvite: { ...holding(toMine), state: toMine, go: () => {} },
			profile: { ...holding(undefined), note: undefined },
			lastRoom: { of: () => undefined },
			community: {
				cards,
				links: {
					invite: COMMUNITY_INVITE,
					install: installs ? INSTALL : undefined,
					open: undefined,
				},
			},
			roster,
			move: { ...holding(move), state: move, join: async () => {} },
			// The ways out of a public room have their own tests (OtherRooms.test.ts).
			elsewhere: {
				ways: { ...holding(NO_WAYS), state: NO_WAYS, go: () => Promise.resolve(undefined) },
				people: { ...holding(undefined), state: undefined, watch: () => () => {} },
				home: 'mine',
			},
			onMember() {},
			onProfile() {},
			onAudience() {},
			onQr() {},
			onLeaveNow() {},
			daily: { ...holding(daily), state: daily },
			onDaily() {},
			onWatch,
			version: { checkNow: () => Promise.resolve(false) },
			relaunch: UNAVAILABLE,
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** The panel in the room, as HTML, with those in `live` streaming. */
const inRoomIn = (locale: Locale, live: readonly string[] = [], roster: Roster = []): string =>
	panelIn(locale, { phase: 'in', room: room(live) }, { roster });

/** Each member's row, as HTML, in the room's order. */
const rowsOf = (html: string): string[] =>
	[...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) => row ?? '');

const rowsIn = (locale: Locale, live: readonly string[] = [], roster: Roster = []): string[] =>
	rowsOf(inRoomIn(locale, live, roster));

/** What screen readers hear of some HTML: its text, without what's hidden from them. */
const heard = (html: string): string =>
	html
		.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

/** A button whose words, after any icon, are `text`. */
const buttonSaying = (text: string) =>
	new RegExp(
		`<button[^>]*>(?:<svg[^>]*>.*?</svg>)?\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*</button>`,
		's',
	);

describe('the room’s panel', () => {
	it('makes the player’s own row a button that opens a dialog, their profile, as another person’s opens their card', () => {
		const [luna = '', sol = '', bot = ''] = rowsIn('en');
		const opensDialog = /^\s*<button type="button" class="member[^"]*" aria-haspopup="dialog"/;
		expect(luna).toMatch(opensDialog);
		expect(sol).toMatch(opensDialog);
		expect(bot).not.toContain('aria-haspopup');
	});

	it('ends a member’s row in their level, and has none for a bot or one without', () => {
		const t = translator('en');
		const [luna = '', sol = '', bot = ''] = rowsIn('en');
		expect(luna).toMatch(LEVEL);
		expect(luna.indexOf('Luna')).toBeLessThan(luna.search(LEVEL));
		expect(luna.indexOf(t('member.you'))).toBeLessThan(luna.search(LEVEL));
		expect(sol).toContain('Sol');
		expect(sol).not.toMatch(LEVEL);
		expect(bot).toContain(t('member.bot'));
		expect(bot).not.toMatch(LEVEL);
	});

	it.each(LOCALES)('shows the level in short and says it in words, in %s', (locale) => {
		const t = translator(locale);
		const [luna = ''] = rowsIn(locale);
		expect(luna).toContain(`<span aria-hidden="true">${t('member.level', { level: 7 })}</span>`);
		expect(luna).toContain(`>${t('member.levelLabel', { level: 7 })}</span>`);
	});

	it('crowns the host after their name, and says so in words', () => {
		const t = translator('en');
		const [luna = '', sol = ''] = rowsIn('en');
		expect(luna).toMatch(/<span class="name[^"]*">Luna<\/span>\s*<span class="crown/);
		expect(heard(luna)).toContain(`${t('member.you')} · ${t('member.host')}`);
		expect(sol).not.toContain('class="crown');
		expect(heard(sol)).not.toContain(t('member.host'));
	});

	it.each(LOCALES)('says how each one is, as the plaza has them, in %s', (locale) => {
		const t = translator(locale);
		const roster: Roster = [
			{
				id: LUNA,
				name: 'Luna',
				avatar: null,
				host: true,
				crown: true,
				away: false,
				watching: false,
				you: true,
				team: false,
				table: null,
			},
			{
				id: SOL,
				name: 'Sol',
				avatar: null,
				host: false,
				crown: false,
				away: false,
				watching: false,
				you: false,
				team: false,
				table: 'games',
			},
			{
				id: BOT,
				name: 'Pixel',
				avatar: null,
				host: false,
				crown: false,
				away: false,
				watching: false,
				you: false,
				team: false,
				table: 'games',
			},
		];
		const [luna = '', sol = '', bot = ''] = rowsIn(locale, [], roster);
		const says = (row: string) => /<span class="says[^"]*">(.*?)<\/span>/s.exec(row)?.[1];
		expect(says(luna)).toBe([t('member.you'), t('member.host'), t('plaza.about')].join(' · '));
		expect(says(sol)).toBe(t('plaza.atTable'));
		expect(says(bot)).toBe([t('member.bot'), t('plaza.atTable')].join(' · '));
		// Where the plaza has nobody, as in the audience, it says only what they are.
		const [, alone = ''] = rowsIn(locale);
		expect(says(alone)).toBeUndefined();
	});

	it('says who’s away or only watching in that place, whatever the plaza has', () => {
		const t = translator('en');
		const lobby = room();
		const quiz = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		// Sol only watches the game running, and dropped meanwhile.
		const players = [
			player(LUNA, 'Luna', { level: 7 }),
			player(SOL, 'Sol', { level: null, role: 'spectator' }),
		];
		const html = panelIn(
			'en',
			{
				phase: 'in',
				room: { ...lobby, online: [LUNA], view: { ...lobby.view, game: quiz, players } },
			},
			{
				roster: [
					{
						id: SOL,
						name: 'Sol',
						avatar: null,
						host: false,
						crown: false,
						away: true,
						watching: true,
						you: false,
						team: false,
						table: 'games',
					},
				],
			},
		);
		const [, sol = ''] = rowsOf(html);
		expect(heard(sol)).toContain(`${t('member.watching')} · ${t('member.away')}`);
		expect(heard(sol)).not.toContain(t('plaza.atTable'));
	});

	it('marks the streamer’s row after their name, as live in words for screen readers', () => {
		const t = translator('en');
		const [luna = '', sol = '', bot = ''] = rowsIn('en', [SOL]);
		expect(sol).toMatch(LIVE);
		expect(sol.indexOf('Sol')).toBeLessThan(sol.search(LIVE));
		expect(heard(sol)).toContain(t('live.memberLabel', { name: 'Sol' }));
		expect(luna).not.toMatch(LIVE);
		expect(bot).not.toMatch(LIVE);

		// Luna, at level 7, streams too: her mark comes after her name, her level at the row's end.
		const [both = ''] = rowsIn('en', [LUNA]);
		expect(both.search(LIVE)).toBeLessThan(both.indexOf(t('member.you')));
		expect(both.indexOf(t('member.you'))).toBeLessThan(both.search(LEVEL));
	});

	it.each(LOCALES)('shows its word and says who is live in words, in %s', (locale) => {
		const t = translator(locale);
		const [, sol = ''] = rowsIn(locale, [SOL]);
		expect(sol).toContain(`aria-hidden="true">${t('live.chip')}</span>`);
		expect(heard(sol)).toContain(t('live.memberLabel', { name: 'Sol' }));
	});

	it.each(LOCALES)(
		'marks the row of one on Partydita’s team after their name, as the team in words, in %s',
		(locale) => {
			const t = translator(locale);
			const lobby = room();
			const players = lobby.view.players.map((player) =>
				player.id === SOL ? { ...player, team: true as const } : player,
			);
			const html = panelIn(locale, {
				phase: 'in',
				room: { ...lobby, view: { ...lobby.view, players } },
			});
			const [luna = '', sol = '', bot = ''] = rowsOf(html);
			expect(sol).toMatch(TEAM);
			expect(sol.indexOf('Sol')).toBeLessThan(sol.search(TEAM));
			expect(sol).toContain(`aria-hidden="true">${t('team.chip')}</span>`);
			expect(heard(sol)).toContain(t('team.label'));
			expect(luna).not.toMatch(TEAM);
			expect(bot).not.toMatch(TEAM);
		},
	);
});

describe('the room’s panel’s rows and ranks', () => {
	// Luna at level 7, silver, the first rank with a ring; Sol at 2, bronze, the first, with none.
	beforeAll(() =>
		provideLevels(
			holding(
				new Map([
					[LUNA, 7],
					[SOL, 2],
				]),
			),
		),
	);
	afterAll(() => provideLevels(undefined));

	it('rings each member’s avatar in their rank’s colors, where their rank has a ring', () => {
		const [luna = '', sol = '', bot = ''] = rowsIn('en');
		expect(luna).toMatch(/class="avatar[^"]*"[^>]*--ring-colors: conic-gradient/);
		expect(sol).not.toContain('--ring-colors: conic');
		expect(bot).not.toContain('--ring-colors: conic');
	});
});

describe('the room’s panel in the audience while a game runs', () => {
	/** Luna's room running Trivia, the player in its audience. */
	function watching(locale: Locale, onWatch?: () => void): string {
		const lobby = room();
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		return panelIn(
			locale,
			{
				phase: 'in',
				room: { ...lobby, you: 'p-zoe', view: { ...lobby.view, game }, audience: { points: 40 } },
			},
			{ onWatch },
		);
	}

	it.each(LOCALES)('says which game runs, with "Watch the game" to go to it, in %s', (locale) => {
		const t = translator(locale);
		const html = watching(locale, () => {});
		const name = GAMES.quiz?.name[locale] ?? '';
		expect(html).toContain(`>${t('room.gameOn', { game: name })}</span>`);
		expect(html).toMatch(buttonSaying(t('audienceGame.watch')));
		expect(html.indexOf(t('room.gameOn', { game: name }))).toBeLessThan(
			html.indexOf(t('audienceGame.watch')),
		);
	});

	it('offers no way to a game where none is given', () => {
		expect(watching('en')).not.toContain(translator('en')('audienceGame.watch'));
	});

	it('keeps the game and the way to it over who’s in the room', () => {
		const t = translator('en');
		const html = watching('en', () => {});
		const name = GAMES.quiz?.name.en ?? '';
		const way = html.indexOf(t('audienceGame.watch'));
		expect(way).toBeGreaterThan(html.indexOf(t('room.gameOn', { game: name })));
		expect(way).toBeLessThan(html.indexOf('class="members'));
	});
});

describe('the room’s panel at the door of a room where someone streams', () => {
	it.each(LOCALES)('says who streams, one or several, and asks first, in %s', (locale) => {
		const t = translator(locale);
		const one = panelIn(locale, { phase: 'door', streamers: ['Luna'] });
		const several = panelIn(locale, { phase: 'door', streamers: ['Luna', 'Sol', 'Caro'] });
		expect(one).toContain(`>${t('door.streamingOne', { names: 'Luna' })}</h3>`);
		expect(several).toContain(
			`>${t('door.streamingMany', { names: `Luna, Sol ${t('door.and')} Caro` })}</h3>`,
		);
		for (const html of [one, several]) {
			expect(html).toContain(`>${t('door.body')}</p>`);
			expect(html).toMatch(buttonSaying(t('door.join')));
			expect(html).toMatch(buttonSaying(t('door.back')));
			expect(html).not.toContain(t('room.connecting'));
		}
	});

	it.each(LOCALES)(
		'shows the door alone, "Go back" before "Join", the primary, in %s',
		(locale) => {
			const t = translator(locale);
			const html = panelIn(
				locale,
				{ phase: 'door', streamers: ['Luna'] },
				{
					invite: async () => 'copied',
				},
			);
			expect(html.indexOf(t('door.back'))).toBeLessThan(html.indexOf(t('door.join')));
			expect(html).toMatch(
				new RegExp(`<button type="button" class="button primary[^"]*"[^>]*>\\s*${t('door.join')}`),
			);
			// The player isn't in the room yet: nothing to invite to, nobody listed, no way out.
			expect(html).not.toMatch(buttonSaying(t('room.invite')));
			expect(html).not.toContain(t('room.members'));
			expect(html).not.toContain(t('community.join'));
		},
	);

	it('takes the focus on itself, never on "Join", named by its title', () => {
		const html = panelIn('en', { phase: 'door', streamers: ['Luna'] });
		const door = /<section class="door[^"]*" tabindex="-1" aria-labelledby="([^"]+)"/.exec(html);
		expect(door).not.toBeNull();
		expect(html).toContain(`<h3 id="${door?.[1] ?? ''}"`);
		expect(html).not.toContain('autofocus');
	});

	it('draws the room’s shape while it gets in with nothing of the room to show, saying so to screen readers', () => {
		const t = translator('en');
		const html = panelIn('en', { phase: 'connecting' });
		expect(html).toMatch(/<div class="shape[^"]*" aria-hidden="true" inert=""><div class="panel/);
		expect(html).toContain(t('room.connecting'));
		expect(html).not.toMatch(/class="status said/);
		expect(html).not.toContain(t('room.members'));
	});

	it('says the player is getting in, with no door, while the room opens', () => {
		const t = translator('en');
		const html = panelIn('en', { phase: 'connecting' });
		expect(html).toContain(t('room.connecting'));
		expect(html).not.toContain(t('door.body'));
	});

	// The pause over the whole screen says why, with "Try again": the panel only shows the room.
	it.each(LOCALES)('leaves a door whose time ran out to the pause, in %s', (locale) => {
		const t = translator(locale);
		const html = panelIn(locale, {
			phase: 'out',
			exit: { why: 'closed', reason: 'live_timeout', code: 4011 },
		});
		expect(html).not.toContain(t('door.timedOut'));
		expect(html).not.toMatch(buttonSaying(t('failure.retry')));
		expect(html).not.toContain(t('door.body'));
	});
});

describe('the room’s panel in its audience', () => {
	/**
	 * Luna's room as Beto sees it from its audience, with `points` of his own, and the view's
	 * audience changed by `audience`.
	 */
	function inAudience(
		audience: Partial<RoomAudience> = {},
		{ points = 0, players }: { points?: number; players?: readonly RoomPlayer[] } = {},
	): RoomSnapshot {
		const lobby = room();
		const view: RoomView = {
			...lobby.view,
			players: players ?? lobby.view.players,
			audience: { ...lobby.view.audience, count: 2, seats: 3, ...audience },
		};
		return { ...lobby, you: BETO, view, audience: { points } };
	}

	const audienceIn = (locale: Locale, room: RoomSnapshot): string =>
		panelIn(locale, { phase: 'in', room });

	it('shows who’s in the room with nothing to open, and no "Invite"', () => {
		const t = translator('en');
		const html = audienceIn('en', inAudience());
		const rows = rowsOf(html);
		expect(rows).toHaveLength(3);
		expect(rows.join('')).toContain('Luna');
		for (const row of rows) expect(row).not.toContain('<button');
		expect(html).not.toMatch(buttonSaying(t('room.invite')));
	});

	it('no longer says the room is full, and leaves the card’s place to its own code', () => {
		const t = translator('en');
		const html = audienceIn('en', inAudience({ seats: 0 }));
		expect(html).not.toMatch(/<p class="status said[^"]*" role="status">/);
		// The card comes in a chunk of its own as the panel shows, which a page drawn to HTML never
		// fetches.
		expect(html).not.toContain(t('inAudience.title'));
	});
});

describe('the room’s panel with an audience', () => {
	/** Luna's room, as `you` sees it, with `count` in its audience. */
	function withAudience(count: number, you = LUNA): RoomSnapshot {
		const luna = room();
		return {
			...luna,
			you,
			view: { ...luna.view, audience: { ...luna.view.audience, count } },
		};
	}

	/** What follows "In the room" on its line: the audience's count, as a button or a chip. */
	const crowdOf = (html: string) =>
		/<div class="heading[^"]*">\s*<h3[^>]*>[^<]*<\/h3>(.*?)<\/div>\s*<ul/s.exec(html)?.[1]?.trim();

	it.each(LOCALES)('shows everyone how many are in it while anyone is, in %s', (locale) => {
		const t = translator(locale);
		const crowd = crowdOf(panelIn(locale, { phase: 'in', room: withAudience(3, SOL) })) ?? '';
		expect(crowd).toMatch(/^<span class="chip[^"]*">/);
		expect(crowd).toContain(`>${t('roomAudience.count', { count: 3 })}</span>`);
		expect(crowd).not.toContain('<button');
	});

	it('shows nothing of it to a member while nobody is in it', () => {
		expect(crowdOf(panelIn('en', { phase: 'in', room: withAudience(0, SOL) }))).toBe('');
	});

	it.each([0, 4])(
		'always shows the host the count, %i, as the button that opens its list',
		(count) => {
			const t = translator('en');
			const crowd = crowdOf(panelIn('en', { phase: 'in', room: withAudience(count) })) ?? '';
			expect(crowd).toMatch(/^<button type="button" class="button secondary small[^"]*"[^>]*>/);
			expect(crowd).toMatch(/^<button[^>]*aria-haspopup="dialog"/);
			expect(crowd).toMatch(buttonSaying(t('roomAudience.count', { count })));
		},
	);

	it('shows it in the audience too', () => {
		const t = translator('en');
		const inAudience: RoomSnapshot = { ...withAudience(5, 'a-mar'), audience: { points: 0 } };
		const crowd = crowdOf(panelIn('en', { phase: 'in', room: inAudience })) ?? '';
		expect(crowd).toContain(`>${t('roomAudience.count', { count: 5 })}</span>`);
		expect(crowd).not.toContain('<button');
	});
});

describe('the room’s panel’s "Invite" and QR code', () => {
	/** The panel in the lobby, as HTML, where the platform invites or not. */
	const lobbyIn = (locale: Locale, invites: boolean): string =>
		panelIn(locale, { phase: 'in', room: room() }, invites ? { invite: async () => 'copied' } : {});

	/** The QR code's round button, as HTML: named for screen readers, and opening a dialog. */
	const buttonOf = (locale: Locale) =>
		new RegExp(
			`<button type="button" class="round[^"]*" aria-label="${translator(locale)('room.qr')}" aria-haspopup="dialog">\\s*<svg[^>]*aria-hidden="true"`,
		);

	it.each(LOCALES)('puts "Invite" first, the QR code right after it, in %s', (locale) => {
		const t = translator(locale);
		const html = lobbyIn(locale, true);
		const line = /<div class="invite[^"]*">(.*?)<\/div>/s.exec(html)?.[1] ?? '';
		expect(line).toMatch(buttonSaying(t('room.invite')));
		expect(line.search(buttonSaying(t('room.invite')))).toBeLessThan(line.search(buttonOf(locale)));
		// Over who's in the room.
		expect(html.indexOf('class="invite')).toBeLessThan(html.indexOf('class="members'));
	});

	it('shows neither where the platform can’t invite', () => {
		const html = lobbyIn('en', false);
		expect(html).not.toMatch(buttonOf('en'));
		expect(html).not.toContain('class="invite');
	});

	it('shows neither to the room’s audience', () => {
		const audience: RoomSnapshot = { ...room(), you: BETO, audience: { points: 0 } };
		const html = panelIn(
			'en',
			{ phase: 'in', room: audience },
			{ invite: async () => 'copied', copyLink: async () => true },
		);
		expect(html).not.toMatch(buttonOf('en'));
		expect(html).not.toMatch(buttonSaying(translator('en')('room.invite')));
		expect(html).not.toMatch(buttonSaying(translator('en')('room.copyLink')));
	});

	// A computer shows it, by its layout, in CSS: a phone keeps the line as it was.
	it.each(LOCALES)(
		'puts "Copy link" between "Invite" and the QR code where the platform invites by the link, in %s',
		(locale) => {
			const t = translator(locale);
			const html = panelIn(
				locale,
				{ phase: 'in', room: room() },
				{ invite: async () => 'shared', copyLink: async () => true },
			);
			const invite = html.search(buttonSaying(t('room.invite')));
			const copy = html.search(/<div class="copy[^"]*">/);
			expect(invite).toBeGreaterThan(-1);
			expect(copy).toBeGreaterThan(invite);
			expect(html.slice(copy)).toMatch(
				new RegExp(`^<div class="copy[^"]*">\\s*${buttonSaying(t('room.copyLink')).source}`, 's'),
			);
			expect(html.search(buttonOf(locale))).toBeGreaterThan(copy);
		},
	);

	it('shows no "Copy link" where the platform’s invite is its own', () => {
		const html = lobbyIn('en', true);
		expect(html).toMatch(buttonSaying(translator('en')('room.invite')));
		expect(html).not.toMatch(buttonSaying(translator('en')('room.copyLink')));
		expect(html).not.toContain('class="copy');
	});

	// The public room's own link, copied or in its QR code, would bring friends among strangers.
	it.each(LOCALES)(
		'shows "Invite" alone where it goes to the player’s own room, from a public room, in %s',
		(locale) => {
			const t = translator(locale);
			const html = panelIn(
				locale,
				{ phase: 'in', room: room() },
				{
					invite: async () => 'shared',
					copyLink: async () => true,
					toMine: { kind: 'mine', room: { roomId: 'room-0wn', code: 'HOME' } },
				},
			);
			const line = /<div class="invite[^"]*">(.*?)<\/div>/s.exec(html)?.[1] ?? '';
			expect(line).toMatch(buttonSaying(t('room.invite')));
			expect(line).not.toMatch(/disabled/);
			expect(html).not.toMatch(buttonOf(locale));
			expect(html).not.toMatch(buttonSaying(t('room.copyLink')));
		},
	);

	it('keeps "Invite" out of reach while the player’s own room comes, from a public room', () => {
		const html = panelIn(
			'en',
			{ phase: 'in', room: room() },
			{ invite: async () => 'shared', toMine: { kind: 'coming' } },
		);
		const line = /<div class="invite[^"]*">(.*?)<\/div>/s.exec(html)?.[1] ?? '';
		expect(line).toMatch(/<button[^>]*disabled/);
		expect(html).not.toMatch(buttonOf('en'));
	});
});

describe('the room’s panel and the community', () => {
	/** Luna's room, alone in it while `alone`, after `last`, the game that ended last, if any. */
	function lobby({ alone = false, last }: { alone?: boolean; last?: string } = {}): RoomSnapshot {
		const luna = room();
		const lastResult =
			last === undefined ? null : { gameId: last, scores: {}, winners: [], at: NOW };
		const players = alone ? [player(LUNA, 'Luna', { level: 7 })] : luna.view.players;
		const bots = { max: 3, seats: alone ? 0 : 1, humansOnly: [] };
		return {
			...luna,
			view: { ...luna.view, players, lastResult, bots },
			online: alone ? [LUNA] : luna.online,
		};
	}

	const inLobby = (
		locale: Locale,
		snapshot: RoomSnapshot,
		options: Parameters<typeof panelIn>[2] = {},
	): string => panelIn(locale, { phase: 'in', room: snapshot }, options);

	/** The community's card, as HTML, by its title's words, or nothing. */
	const cardOf = (html: string) =>
		/<section class="invitation[^"]*" aria-labelledby="[^"]+">(.*?)<\/section>/s.exec(html)?.[1];

	/** Discord's own symbol, which a screen reader skips. */
	const SYMBOL = `src="${DISCORD_SYMBOL}" alt=""`;

	/** A link that says `text`, and where it leads. */
	const linkTo = (html: string, text: string) =>
		new RegExp(
			`<a class="([^"]*)" href="([^"]+)"[^>]*>(?:(?!</a>).)*${text}(?:(?!</a>).)*</a>`,
			's',
		).exec(html);

	it.each(LOCALES)('links to the community at its foot, as a link, in %s', (locale) => {
		const t = translator(locale);
		const html = inLobby(locale, lobby(), { invite: async () => 'copied' });
		const link = linkTo(html, t('community.join'));
		expect(link?.slice(1, 3)).toEqual([expect.stringMatching(/^link\b/), COMMUNITY_INVITE]);
		expect(link?.[0]).toContain('target="_blank"');
		// Discord's symbol before its words, which say where it leads: the symbol says nothing more to
		// a screen reader.
		expect(link?.[0]).toContain(SYMBOL);
		expect(html.indexOf('class="members')).toBeLessThan(link?.index ?? -1);
	});

	it.each(LOCALES)('offers to add Partydita to a server after a game, in %s', (locale) => {
		const t = translator(locale);
		const name = GAMES.quiz?.name[locale] ?? '';
		const html = inLobby(locale, lobby({ last: 'quiz' }));
		const link = linkTo(html, t('community.addToServer'));
		expect(link?.[2]).toBe(INSTALL?.replace(/&/g, '&amp;'));
		expect(html.indexOf(t('room.lastGame', { game: name }))).toBeLessThan(link?.index ?? -1);
		// At the foot, after the community's own.
		expect(linkTo(html, t('community.join'))?.index ?? Infinity).toBeLessThan(link?.index ?? -1);
		// Before any game, and for a build that doesn't know its Discord app, there's none.
		expect(inLobby(locale, lobby())).not.toContain(t('community.addToServer'));
		const unknown = inLobby(locale, lobby({ last: 'quiz' }), { installs: false });
		expect(unknown).not.toContain(t('community.addToServer'));
	});

	it.each(LOCALES)('invites a room that waits for players to the community, in %s', (locale) => {
		const t = translator(locale);
		const html = inLobby(locale, lobby({ alone: true }));
		const card = cardOf(html) ?? '';
		expect(card).toContain(`>${t('community.waitingTitle')}</h3>`);
		expect(card).toContain(`>${t('community.waitingBody')}</p>`);
		expect(card).toContain(`aria-label="${t('community.close')}"`);
		expect(linkTo(card, t('community.join'))?.slice(1, 3)).toEqual([
			expect.stringMatching(/^join\b/),
			COMMUNITY_INVITE,
		]);
		// Discord's symbol before its words, since it leads there.
		expect(linkTo(card, t('community.join'))?.[0]).toContain(SYMBOL);
		// Under who's in the room.
		expect(html.indexOf('class="members')).toBeLessThan(html.indexOf(t('community.waitingTitle')));
		// A room with players enough has none.
		expect(cardOf(inLobby(locale, lobby()))).toBeUndefined();
	});

	it.each(LOCALES)(
		'invites the room to the community’s night after the awards, in %s',
		(locale) => {
			const t = translator(locale);
			const html = inLobby(locale, lobby({ last: 'awards' }));
			const card = cardOf(html) ?? '';
			expect(card).toContain(`>${t('community.nightTitle')}</h3>`);
			expect(card).toContain(`>${t('community.nightBody')}</p>`);
			expect(linkTo(card, t('community.join'))?.[2]).toBe(COMMUNITY_INVITE);
			expect(linkTo(card, t('community.join'))?.[0]).toContain(SYMBOL);
			// Under the last game, over who's in the room, and the links at the foot.
			const name = GAMES.awards?.name[locale] ?? '';
			expect(html.indexOf(t('room.lastGame', { game: name }))).toBeLessThan(
				html.indexOf(t('community.nightTitle')),
			);
			expect(html.indexOf(t('community.nightTitle'))).toBeLessThan(html.indexOf('class="members'));
			expect(html.indexOf('class="members')).toBeLessThan(html.indexOf(t('community.addToServer')));
		},
	);

	it('shows one card at a time, the night’s first', () => {
		const t = translator('en');
		const html = inLobby('en', lobby({ alone: true, last: 'awards' }));
		expect(html).toContain(t('community.nightTitle'));
		expect(html).not.toContain(t('community.waitingTitle'));
		expect(html.match(/<section class="invitation/g)).toHaveLength(1);
	});

	it('shows none once closed on the device, and the next one due instead', () => {
		const t = translator('en');
		const cards = createCommunityCards(UNAVAILABLE);
		cards.close('night');
		const html = inLobby('en', lobby({ alone: true, last: 'awards' }), { cards });
		expect(html).not.toContain(t('community.nightTitle'));
		expect(html).toContain(t('community.waitingTitle'));
		cards.close('waiting');
		expect(
			cardOf(inLobby('en', lobby({ alone: true, last: 'awards' }), { cards })),
		).toBeUndefined();
	});

	it('shows each only in the room it first showed in since the page loaded', () => {
		const cards = createCommunityCards(UNAVAILABLE);
		cards.shown('waiting', 'room-other');
		expect(cardOf(inLobby('en', lobby({ alone: true }), { cards }))).toBeUndefined();
		cards.shown('night', 'room-8c1f2e');
		expect(cardOf(inLobby('en', lobby({ alone: true, last: 'awards' }), { cards }))).toContain(
			translator('en')('community.nightTitle'),
		);
	});

	it('shows none to the room’s audience, nor the link to add Partydita', () => {
		const t = translator('en');
		const alone = lobby({ alone: true, last: 'awards' });
		const html = inLobby('en', { ...alone, you: BETO, audience: { points: 0 } });
		expect(cardOf(html)).toBeUndefined();
		expect(html).not.toContain(t('community.addToServer'));
		// The community's link stays.
		expect(linkTo(html, t('community.join'))?.[2]).toBe(COMMUNITY_INVITE);
	});

	it('shows none while a game runs', () => {
		const alone = lobby({ alone: true, last: 'awards' });
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		const html = inLobby('en', { ...alone, view: { ...alone.view, game } });
		expect(cardOf(html)).toBeUndefined();
	});

	it('shows none once the stay is over, with the room as it last was', () => {
		const html = panelIn('en', { phase: 'out', exit: { why: 'closed', reason: 'live_timeout' } });
		expect(cardOf(html)).toBeUndefined();
	});
});

describe('the room’s panel and the Daily Trivia', () => {
	const today: DailyCard = { kind: 'today', status: TODAY };

	/** Luna's room in its lobby, alone in it while `alone`. */
	function lobby(alone: boolean): RoomSnapshot {
		const luna = room();
		if (!alone) return luna;
		return {
			...luna,
			view: {
				...luna.view,
				players: [player(LUNA, 'Luna', { level: 7 })],
				bots: { max: 3, seats: 0, humansOnly: [] },
			},
			online: [LUNA],
		};
	}

	const inLobby = (locale: Locale, snapshot: RoomSnapshot, daily: DailyCard = today): string =>
		panelIn(locale, { phase: 'in', room: snapshot }, { daily });

	/** The Daily Trivia's card, as HTML, or nothing. */
	const dailyOf = (html: string) =>
		/<section class="card[^"]*" aria-labelledby="[^"]+">(.*?)<\/section>/s.exec(html)?.[1];

	it.each(LOCALES)('shows its card while the room waits for players, in %s', (locale) => {
		const t = translator(locale);
		const html = inLobby(locale, lobby(true));
		const card = dailyOf(html) ?? '';
		// A card of the panel's, its title under the room's own.
		expect(card).toMatch(
			new RegExp(`<h3 id="[^"]+-title" class="title[^"]*">${t('daily.number', { day: 14 })}</h3>`),
		);
		expect(card).toContain(t('daily.cardBody', { count: 5 }));
		expect(card).toMatch(
			new RegExp(`<button type="button"[^>]*>\\s*${t('daily.cardStart')}\\s*</button>`),
		);
		expect(html).toMatch(/<section class="card[^"]*" aria-labelledby="[^"]+-title">/);
		// Under who's in the room, in the place of the community's card that waits with it.
		expect(html.indexOf('class="members')).toBeLessThan(html.indexOf(t('daily.cardStart')));
		expect(html).not.toContain(t('community.waitingTitle'));
		expect(html).not.toContain('<section class="invitation');
	});

	it('leaves its place to the community’s card once today’s play is finished', () => {
		const t = translator('en');
		const finished: DailyCard = { kind: 'today', status: statusAfter(RESULT) };
		const html = inLobby('en', lobby(true), finished);
		expect(html).toContain(t('community.waitingTitle'));
		expect(dailyOf(html)).toBeUndefined();
		// And shows the finished play where the community's card doesn't.
		const cards = createCommunityCards(UNAVAILABLE);
		cards.close('waiting');
		const alone = panelIn(
			'en',
			{ phase: 'in', room: lobby(true) },
			{
				daily: finished,
				cards,
			},
		);
		expect(dailyOf(alone)).toContain(t('daily.seeResult'));
		expect(alone).not.toContain('<section class="invitation');
	});

	it('takes the place of the night’s card too while the room waits', () => {
		const t = translator('en');
		const alone = lobby(true);
		const after = {
			...alone,
			view: { ...alone.view, lastResult: { gameId: 'awards', scores: {}, winners: [], at: NOW } },
		};
		const html = inLobby('en', after);
		expect(dailyOf(html)).toContain(t('daily.cardStart'));
		expect(html).not.toContain(t('community.nightTitle'));
	});

	it('shows none in a room with players enough', () => {
		expect(dailyOf(inLobby('en', lobby(false)))).toBeUndefined();
	});

	it('says where a play left halfway stands, with "Continue"', () => {
		const t = translator('en');
		const card = dailyOf(inLobby('en', lobby(true), { kind: 'today', status: HALFWAY })) ?? '';
		expect(card).toContain(t('daily.unfinished', { hits: 1, total: 5 }));
		expect(card).toMatch(/<button type="button"[^>]*>\s*Continue\s*<\/button>/);
	});

	it('shows none to the room’s audience', () => {
		const alone = lobby(true);
		expect(
			dailyOf(inLobby('en', { ...alone, you: BETO, audience: { points: 0 } })),
		).toBeUndefined();
	});

	it('shows none while a game runs', () => {
		const alone = lobby(true);
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		expect(dailyOf(inLobby('en', { ...alone, view: { ...alone.view, game } }))).toBeUndefined();
	});

	it('shows none where the server has none today, or before it’s known', () => {
		expect(dailyOf(inLobby('en', lobby(true), { kind: 'off' }))).toBeUndefined();
		expect(dailyOf(inLobby('en', lobby(true), { kind: 'unknown' }))).toBeUndefined();
	});

	it('shows none once the stay is over, with the room as it last was', () => {
		const html = panelIn(
			'en',
			{ phase: 'out', exit: { why: 'closed', reason: 'live_timeout' } },
			{ daily: today },
		);
		expect(dailyOf(html)).toBeUndefined();
	});
});

describe('the room’s panel’s "Join with a code"', () => {
	const inRoomWith = (locale: Locale, move: MoveState): string =>
		panelIn(locale, { phase: 'in', room: room() }, { move });

	/** The field's input, by its label's words. */
	const fieldOf = (html: string, label: string) =>
		new RegExp(`<label for="([^"]+)"[^>]*>${label}</label>`).exec(html)?.[1];

	it.each(LOCALES)(
		'offers the field for another room’s code with "Join", over the community’s links, in %s',
		(locale) => {
			const t = translator(locale);
			const html = inRoomWith(locale, { kind: 'idle' });
			const input = fieldOf(html, t('room.joinWithCode'));
			expect(input).toBeDefined();
			expect(html).toMatch(
				new RegExp(`<input(?=[^>]*id="${input ?? ''}")(?=[^>]*maxlength="${ROOM_CODE_LENGTH}")`),
			);
			expect(html).toMatch(buttonSaying(t('room.join')));
			expect(html.indexOf('class="members')).toBeLessThan(html.indexOf(t('room.joinWithCode')));
			expect(html.indexOf(t('room.joinWithCode'))).toBeLessThan(html.indexOf(t('community.join')));
		},
	);

	it('offers it in the room’s audience too, and after a stay that’s over', () => {
		const t = translator('en');
		const lobby = room();
		const audience = { ...lobby, you: BETO, audience: { points: 0 } };
		expect(panelIn('en', { phase: 'in', room: audience })).toContain(t('room.joinWithCode'));
		const over = panelIn('en', { phase: 'out', exit: { why: 'closed', reason: 'replaced' } });
		expect(over).toContain(t('room.joinWithCode'));
	});

	it('offers none at a live room’s door, where the player isn’t in the room yet', () => {
		const t = translator('en');
		expect(panelIn('en', { phase: 'door', streamers: ['Luna'] })).not.toContain(
			t('room.joinWithCode'),
		);
	});

	it.each(LOCALES)('says its room is on its way on "Join", in %s', (locale) => {
		const t = translator(locale);
		const html = inRoomWith(locale, { kind: 'finding' });
		expect(html).toMatch(buttonSaying(t('room.joining')));
		expect(html).not.toMatch(buttonSaying(t('room.join')));
	});

	it.each(LOCALES)(
		'says why a code took the player nowhere under the field, read out as it shows, in %s',
		(locale) => {
			const t = translator(locale);
			for (const [failure, said] of [
				['room.badCode', t('room.badCode', { length: ROOM_CODE_LENGTH })],
				['room.notFound', t('room.notFound')],
				['room.tooManyAttempts', t('room.tooManyAttempts')],
				['room.here', t('room.here')],
				['failure.offline', t('failure.offline')],
			] as const) {
				const html = inRoomWith(locale, { kind: 'failed', failure });
				const error = /<p id="([^"]+)" class="error[^"]*" role="alert">(.*?)<\/p>/.exec(html);
				expect(error?.[2]).toBe(said);
				expect(html).toMatch(new RegExp(`<input[^>]*aria-describedby="${error?.[1] ?? ''}"`));
				expect(html).toMatch(/<input[^>]*aria-invalid="true"/);
			}
			expect(inRoomWith(locale, { kind: 'idle' })).not.toContain('aria-invalid="true"');
		},
	);
});

describe('the room’s panel and its bots', () => {
	const takesOut = translator('en')('member.removeBot', { name: 'Pixel' });
	/** The panel in the lobby of `snapshot`'s room, as HTML. */
	const lobbyOf = (snapshot: RoomSnapshot): string =>
		panelIn('en', { phase: 'in', room: snapshot });
	/** Luna's room, but public, on `you`'s screen: it has no host. */
	const open = (you: string): RoomSnapshot => {
		const own = room();
		return { ...own, you, view: { ...own.view, hostId: null, public: true } };
	};

	it('lets the host take a bot out, and nobody else in a room of their own', () => {
		expect(lobbyOf(room())).toContain(takesOut);
		expect(lobbyOf({ ...room(), you: SOL })).not.toContain(takesOut);
	});

	it('lets nobody take a bot out of a public room, which seats its own, seated or not', () => {
		expect(lobbyOf(open(LUNA))).not.toContain(takesOut);
		expect(lobbyOf(open(SOL))).not.toContain(takesOut);
		expect(lobbyOf({ ...open(BETO), audience: { points: 0 } })).not.toContain(takesOut);
		// The bot is still listed there, as a bot.
		expect(lobbyOf(open(LUNA))).toContain('Pixel');
	});
});
