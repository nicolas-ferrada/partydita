// The room's panel drawn to HTML, unfolded in a lobby: the player's own row and another person's
// open a dialog, and a bot's doesn't; each member's level right after their name, in short and in
// words for screen readers, in every language the app ships, and none for a bot or for one whose
// level the room doesn't know; while anyone streams, the LIVE chip on the streamer's row and the
// room's mark in its first line, each with its words for screen readers; and to a player in the
// room's audience, who's in it with nothing to open; and on a screen too short for it, its first
// line apart from what's under it, which scrolls. And the community: Discord's mark in its first
// line, the link that adds Partydita to a server under the last game, and the community's cards,
// one at a time, by the room's moment, never closed ones nor in another room than the first, and
// none in the audience or while a game runs. And the room's QR code, a button beside "Invite"
// wherever it shows, which opens a dialog. And the Daily Trivia's card while the room waits for
// players, in the community's place until today's play is finished, and once it is, only where the
// community's doesn't show; never in the audience, while a game runs, or where the server has none.
/// <reference types="node" />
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
import type { RoomAudience, RoomPlayer, RoomView } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { createCommunityCards, type CommunityCards } from './communityCards';
import { COMMUNITY_INVITE, installLink } from './communityLinks';
import { statusAfter, type DailyCard } from './daily/dailyStatus';
import { HALFWAY, RESULT, TODAY } from './daily/fixtures';
import { GAMES } from './gameHost/registry';
import RoomPanel from './RoomPanel.svelte';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const BOT = '@bot:1';
const BETO = 'p-beto';
/** The server's clock as the panel reads it. */
const NOW = Date.UTC(2026, 10, 10, 20);

/** Discord's link that adds the app to a server, for a build with its Discord app. */
const INSTALL = installLink('1290000000000000001');

/** The level chip, its scoped class beside its own. */
const CHIP = /class="chip[\s"]/;
/** The word the LIVE chip shows. */
const LIVE = /<span class="word[^"]*" aria-hidden="true">/;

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

/** The panel as HTML, with the stay where `state` says, and no comments. */
function panelIn(
	locale: Locale,
	state: RoomConnectionState,
	unfolded = true,
	{
		onWatch,
		cards = createCommunityCards(UNAVAILABLE),
		installs = true,
		invite,
		daily = { kind: 'unknown' },
	}: {
		readonly onWatch?: (() => void) | undefined;
		readonly cards?: CommunityCards;
		/** Whether the build knows its Discord app, which the link that adds it to a server needs. */
		readonly installs?: boolean;
		readonly invite?: (code: string) => Promise<InviteOutcome>;
		/** Today's Daily Trivia, as the server last said it. */
		readonly daily?: DailyCard;
	} = {},
): string {
	const clock = { now: () => NOW };
	const connection = { ...holding(state), state, clock } as unknown as RoomConnection;
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
	return render(RoomPanel, {
		props: {
			i18n,
			room: { roomId: 'room-8c1f2e', code: 'QX7P' },
			connection,
			games: GAMES,
			unfolded: { ...holding(unfolded), setOpen() {} },
			invite,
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
			onMember() {},
			onProfile() {},
			onAudience() {},
			onQr() {},
			onLeave() {},
			onLeaveNow() {},
			daily: { ...holding(daily), state: daily },
			onDaily() {},
			onWatch,
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** The panel in the room, as HTML, with those in `live` streaming. */
const inRoomIn = (locale: Locale, live: readonly string[] = []): string =>
	panelIn(locale, { phase: 'in', room: room(live) });

/** Each member's row, as HTML, in the room's order. */
const rowsIn = (locale: Locale, live: readonly string[] = []): string[] =>
	[...inRoomIn(locale, live).matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) => row ?? '');

/** The panel's first line, as HTML: its code, the fold and the buttons. */
const firstLineIn = (locale: Locale, live: readonly string[] = []): string =>
	/<div class="top[^"]*">(.*?)<p class="status/s.exec(inRoomIn(locale, live))?.[1] ?? '';

/** What screen readers hear of some HTML: its text, without what's hidden from them. */
const heard = (html: string): string =>
	html
		.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('the room’s panel', () => {
	it('makes the player’s own row a button that opens a dialog, their profile, as another person’s opens their menu', () => {
		const [luna = '', sol = '', bot = ''] = rowsIn('en');
		const opensDialog = /^\s*<button type="button" class="member[^"]*" aria-haspopup="dialog"/;
		expect(luna).toMatch(opensDialog);
		expect(sol).toMatch(opensDialog);
		expect(bot).not.toContain('aria-haspopup');
	});

	it('shows a member’s level right after their name, and none for a bot or one without', () => {
		const t = translator('en');
		const [luna = '', sol = '', bot = ''] = rowsIn('en');
		expect(luna).toMatch(CHIP);
		expect(luna.indexOf('Luna')).toBeLessThan(luna.search(CHIP));
		expect(luna.search(CHIP)).toBeLessThan(luna.indexOf(t('member.you')));
		expect(sol).toContain('Sol');
		expect(sol).not.toMatch(CHIP);
		expect(bot).toContain(t('member.bot'));
		expect(bot).not.toMatch(CHIP);
	});

	it.each(LOCALES)('shows the level in short and says it in words, in %s', (locale) => {
		const t = translator(locale);
		const [luna = ''] = rowsIn(locale);
		expect(luna).toContain(`<span aria-hidden="true">${t('member.level', { level: 7 })}</span>`);
		expect(luna).toContain(`>${t('member.levelLabel', { level: 7 })}</span>`);
	});

	it('marks the streamer’s row after their name, as live in words for screen readers', () => {
		const t = translator('en');
		const [luna = '', sol = '', bot = ''] = rowsIn('en', [SOL]);
		expect(sol).toMatch(LIVE);
		expect(sol.indexOf('Sol')).toBeLessThan(sol.search(LIVE));
		expect(heard(sol)).toContain(t('live.memberLabel', { name: 'Sol' }));
		expect(luna).not.toMatch(LIVE);
		expect(bot).not.toMatch(LIVE);

		// Luna, at level 7, streams too: her mark comes after her level's.
		const [both = ''] = rowsIn('en', [LUNA]);
		expect(both.search(CHIP)).toBeLessThan(both.search(LIVE));
		expect(both.search(LIVE)).toBeLessThan(both.indexOf(t('member.you')));
	});

	it('marks the room as live in its first line, after its code, while anyone streams', () => {
		expect(firstLineIn('en')).not.toMatch(LIVE);
		expect(firstLineIn('en', [LUNA])).toMatch(LIVE);
		const line = firstLineIn('en', [SOL]);
		expect(line).toMatch(LIVE);
		expect(line.indexOf('QX7P')).toBeLessThan(line.search(LIVE));
		expect(line.search(LIVE)).toBeLessThan(line.indexOf('aria-controls'));
		// Once nobody streams, no row is marked either.
		expect(rowsIn('en').join('')).not.toMatch(LIVE);
	});

	it.each(LOCALES)('shows its word and says what is live in words, in %s', (locale) => {
		const t = translator(locale);
		const line = firstLineIn(locale, [SOL]);
		expect(line).toContain(`aria-hidden="true">${t('live.chip')}</span>`);
		expect(heard(line)).toContain(t('live.roomLabel'));
		const [, sol = ''] = rowsIn(locale, [SOL]);
		expect(sol).toContain(`aria-hidden="true">${t('live.chip')}</span>`);
		expect(heard(sol)).toContain(t('live.memberLabel', { name: 'Sol' }));
	});
});

describe('the room’s panel in the audience while a game runs', () => {
	/** Luna's room running Trivia, the player in its audience. */
	function watching(locale: Locale, onWatch?: () => void, unfolded = true): string {
		const lobby = room();
		const game = { id: 'quiz', phase: 'question', deadline: null, view: {} };
		return panelIn(
			locale,
			{
				phase: 'in',
				room: { ...lobby, you: 'p-zoe', view: { ...lobby.view, game }, audience: { points: 40 } },
			},
			unfolded,
			{ onWatch },
		);
	}

	it.each(LOCALES)('says which game runs, with "Watch the game" to go to it, in %s', (locale) => {
		const t = translator(locale);
		const html = watching(locale, () => {});
		const name = GAMES.quiz?.name[locale] ?? '';
		expect(html).toContain(`>${t('room.gameOn', { game: name })}</span>`);
		expect(html).toMatch(new RegExp(`<button[^>]*>${t('audienceGame.watch')}</button>`));
		expect(html.indexOf(t('room.gameOn', { game: name }))).toBeLessThan(
			html.indexOf(t('audienceGame.watch')),
		);
	});

	it('offers no way to a game where none is given', () => {
		expect(watching('en')).not.toContain(translator('en')('audienceGame.watch'));
	});

	it('keeps the game and the way to it in view with who’s in the room folded away', () => {
		const t = translator('en');
		const html = watching('en', () => {}, false);
		const name = GAMES.quiz?.name.en ?? '';
		expect(html).toMatch(/<ul[^>]*class="members[^"]*"[^>]*hidden/);
		const way = html.indexOf(t('audienceGame.watch'));
		expect(way).toBeGreaterThan(html.indexOf(t('room.gameOn', { game: name })));
		expect(way).toBeLessThan(html.indexOf('class="members'));
	});
});

describe('the room’s panel at the door of a room where someone streams', () => {
	/** A button that says `text`, as the panel draws it. */
	const button = (text: string) => new RegExp(`<button[^>]*>${text}</button>`);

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
			expect(html).toMatch(button(t('door.join')));
			expect(html).toMatch(button(t('door.back')));
			expect(html).not.toContain(t('room.connecting'));
		}
	});

	it('takes the focus on itself, never on "Join", named by its title', () => {
		const html = panelIn('en', { phase: 'door', streamers: ['Luna'] });
		const door = /<section class="door[^"]*" tabindex="-1" aria-labelledby="([^"]+)"/.exec(html);
		expect(door).not.toBeNull();
		expect(html).toContain(`<h3 id="${door?.[1] ?? ''}"`);
		expect(html).not.toContain('autofocus');
	});

	it('says the player is getting in, with no door, while the room opens', () => {
		const t = translator('en');
		const html = panelIn('en', { phase: 'connecting' });
		expect(html).toContain(t('room.connecting'));
		expect(html).not.toContain(t('door.body'));
	});

	it.each(LOCALES)('says the door’s time ran out, with "Try again", in %s', (locale) => {
		const t = translator(locale);
		const html = panelIn(locale, {
			phase: 'out',
			exit: { why: 'closed', reason: 'live_timeout', code: 4011 },
		});
		expect(html).toContain(`>${t('door.timedOut')}</p>`);
		expect(html).toMatch(button(t('failure.retry')));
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
		const rows = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) => row ?? '');
		expect(rows).toHaveLength(3);
		expect(rows.join('')).toContain('Luna');
		for (const row of rows) expect(row).not.toContain('<button');
		expect(html).toContain('aria-controls');
		expect(html).not.toContain(`>${t('room.invite')}</button>`);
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

	/** The audience's part of the panel: its count, as a button or as words alone. */
	const crowdOf = (html: string) =>
		/<div id="[^"]+-audience" class="crowd[^"]*"( hidden="")?>(.*?)<\/div>/s.exec(html);

	it.each(LOCALES)('shows everyone how many are in it while anyone is, in %s', (locale) => {
		const t = translator(locale);
		const html = panelIn(locale, { phase: 'in', room: withAudience(3, SOL) });
		const crowd = crowdOf(html);
		expect(crowd?.[1]).toBeUndefined();
		expect(crowd?.[2]).toContain(`>${t('roomAudience.count', { count: 3 })}</span>`);
		expect(crowd?.[2]).not.toContain('<button');
	});

	it('shows nothing of it to a member while nobody is in it', () => {
		const html = panelIn('en', { phase: 'in', room: withAudience(0, SOL) });
		const crowd = crowdOf(html);
		expect(crowd?.[1]).toBe(' hidden=""');
		expect(crowd?.[2]).toBe('');
	});

	it.each([0, 4])(
		'always shows the host the count, %i, as the button that opens its list',
		(count) => {
			const t = translator('en');
			const html = panelIn('en', { phase: 'in', room: withAudience(count) });
			const crowd = crowdOf(html);
			expect(crowd?.[1]).toBeUndefined();
			const button = crowd?.[2]?.trim() ?? '';
			expect(button).toMatch(/^<button type="button" class="member[^"]*" aria-haspopup="dialog">/);
			expect(button).toContain(`>${t('roomAudience.count', { count })}</span></button>`);
		},
	);

	it('folds it away with who’s in the room', () => {
		const html = panelIn('en', { phase: 'in', room: withAudience(3) }, false);
		expect(crowdOf(html)?.[1]).toBe(' hidden=""');
	});

	it('shows it in the audience too, folded away with who’s in the room there as well', () => {
		const t = translator('en');
		const inAudience: RoomSnapshot = { ...withAudience(5, 'a-mar'), audience: { points: 0 } };
		const folded = panelIn('en', { phase: 'in', room: inAudience }, false);
		expect(crowdOf(folded)?.[1]).toBe(' hidden=""');
		const crowd = crowdOf(panelIn('en', { phase: 'in', room: inAudience }));
		expect(crowd?.[1]).toBeUndefined();
		expect(crowd?.[2]).toContain(`>${t('roomAudience.count', { count: 5 })}</span>`);
		expect(crowd?.[2]).not.toContain('<button');
	});

	it('names the count in what the fold shows and hides', () => {
		const html = panelIn('en', { phase: 'in', room: withAudience(3) });
		const controls = /aria-controls="([^"]+)"/.exec(html)?.[1]?.split(' ') ?? [];
		const audienceId = /<div id="([^"]+-audience)"/.exec(html)?.[1];
		expect(controls).toContain(audienceId);
	});
});

describe('the room’s panel on a screen too short for it', () => {
	// Where the panel ends and what scrolls is a browser's layout, which a page drawn to HTML
	// doesn't have, so the panel's own styles are read for it.
	const style =
		readFileSync(new URL('./RoomPanel.svelte', import.meta.url), 'utf8').split('<style>')[1] ?? '';
	/** The declarations of the panel's first rule for `selector`. */
	const rule = (selector: string): string =>
		new RegExp(`\\n\\t${selector.replaceAll('.', '\\.')} \\{([^}]*)\\}`).exec(style)?.[1] ?? '';

	it('keeps its first line, and scrolls everything under it', () => {
		const t = translator('en');
		const luna = room();
		const html = panelIn('en', {
			phase: 'in',
			room: { ...luna, view: { ...luna.view, audience: { ...luna.view.audience, count: 3 } } },
		});
		const panel =
			/^<section class="panel[^"]*"[^>]*>(.*)<\/section>$/s.exec(html.trim())?.[1] ?? '';
		const at = panel.indexOf('<div class="body');
		expect(at).toBeGreaterThan(0);
		const [top, body] = [panel.slice(0, at), panel.slice(at)];
		expect(top).toContain('QX7P');
		expect(top).toContain('aria-controls');
		expect(top).toContain(`>${t('room.leave')}</button>`);
		expect(top).not.toContain('class="members');
		expect(body).toContain('class="members');
		expect(body).toContain(`>${t('roomAudience.count', { count: 3 })}</span>`);
		// The panel shrinks to what the screen leaves it, and the part under its first line scrolls
		// what doesn't fit.
		expect(rule('.panel')).toMatch(/\bflex-direction: column;/);
		expect(rule('.panel')).toMatch(/\bmin-height: 0;/);
		expect(rule('.body')).toMatch(/\bmin-height: 0;/);
		expect(rule('.body')).toMatch(/\boverflow-y: auto;/);
	});
});

describe('the room’s panel’s QR code', () => {
	/** The panel's first line in the lobby, as HTML, where the platform invites or not. */
	const lineIn = (locale: Locale, invites: boolean): string =>
		/<div class="top[^"]*">(.*?)<div class="body/s.exec(
			panelIn(
				locale,
				{ phase: 'in', room: room() },
				true,
				invites ? { invite: async () => 'copied' } : {},
			),
		)?.[1] ?? '';

	/** The QR code's button, as HTML: named for screen readers, and opening a dialog. */
	const buttonOf = (locale: Locale) =>
		new RegExp(
			`<button type="button" class="qr[^"]*" aria-label="${translator(locale)('room.qr')}" aria-haspopup="dialog">\\s*<svg[^>]*aria-hidden="true"`,
		);

	it.each(LOCALES)('puts it right before "Invite", named for screen readers, in %s', (locale) => {
		const t = translator(locale);
		const line = lineIn(locale, true);
		const qr = line.search(buttonOf(locale));
		expect(qr).toBeGreaterThan(line.indexOf('class="community'));
		expect(qr).toBeLessThan(line.indexOf(`>${t('room.invite')}</button>`));
		// Nothing else sits between them.
		expect(line.slice(qr).replace(/<svg.*?<\/svg>/s, '')).toMatch(
			new RegExp(`^<button[^>]*>\\s*</button>\\s*<button[^>]*>${t('room.invite')}</button>`),
		);
	});

	it('shows only where "Invite" does: not where the platform can’t invite', () => {
		expect(lineIn('en', false)).not.toMatch(buttonOf('en'));
	});

	it('shows none to the room’s audience, which has no "Invite"', () => {
		const audience: RoomSnapshot = { ...room(), you: BETO, audience: { points: 0 } };
		const html = panelIn('en', { phase: 'in', room: audience }, true, {
			invite: async () => 'copied',
		});
		expect(html).not.toMatch(buttonOf('en'));
		expect(html).not.toContain(`>${translator('en')('room.invite')}</button>`);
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
		options: Parameters<typeof panelIn>[3] = {},
	): string => panelIn(locale, { phase: 'in', room: snapshot }, true, options);

	/** The community's card, as HTML, by its title's words, or nothing. */
	const cardOf = (html: string) =>
		/<section class="invitation[^"]*" aria-labelledby="[^"]+">(.*?)<\/section>/s.exec(html)?.[1];

	/** A link that says `text`, and where it leads. */
	const linkTo = (html: string, text: string) =>
		new RegExp(
			`<a class="([^"]*)" href="([^"]+)"[^>]*>(?:(?!</a>).)*${text}(?:(?!</a>).)*</a>`,
			's',
		).exec(html);

	it.each(LOCALES)('puts Discord’s mark in the first line, beside "Invite", in %s', (locale) => {
		const t = translator(locale);
		const html = inLobby(locale, lobby(), { invite: async () => 'copied' });
		const line = /<div class="top[^"]*">(.*?)<div class="body/s.exec(html)?.[1] ?? '';
		const mark = new RegExp(
			`<a class="community[^"]*" href="${COMMUNITY_INVITE}" target="_blank" rel="noopener" aria-label="${t('community.join')}"><img[^>]* alt=""[^>]*></a>`,
		);
		expect(line).toMatch(mark);
		expect(line.search(mark)).toBeLessThan(line.indexOf(`>${t('room.invite')}</button>`));
		expect(line.indexOf(`>${t('room.invite')}</button>`)).toBeLessThan(
			line.indexOf(`>${t('room.leave')}</button>`),
		);
	});

	it.each(LOCALES)('offers to add Partydita to a server under the last game, in %s', (locale) => {
		const t = translator(locale);
		const name = GAMES.quiz?.name[locale] ?? '';
		const html = inLobby(locale, lobby({ last: 'quiz' }));
		const link = linkTo(html, t('community.addToServer'));
		expect(link?.[2]).toBe(INSTALL?.replace(/&/g, '&amp;'));
		expect(html.indexOf(t('room.lastGame', { game: name }))).toBeLessThan(link?.index ?? -1);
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
			// Under the last game and the link to add Partydita, over who's in the room.
			expect(html.indexOf(t('community.addToServer'))).toBeLessThan(
				html.indexOf(t('community.nightTitle')),
			);
			expect(html.indexOf(t('community.nightTitle'))).toBeLessThan(html.indexOf('class="members'));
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
		// Discord's mark stays in the first line.
		expect(html).toContain(`aria-label="${t('community.join')}"`);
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
		panelIn(locale, { phase: 'in', room: snapshot }, true, { daily });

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
			new RegExp(`<button type="button"[^>]*>\\s*${t('daily.play')}\\s*</button>`),
		);
		expect(html).toMatch(/<section class="card nested[^"]*"/);
		// Under who's in the room, in the place of the community's card that waits with it.
		expect(html.indexOf('class="members')).toBeLessThan(html.indexOf(t('daily.play')));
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
		const alone = panelIn('en', { phase: 'in', room: lobby(true) }, true, {
			daily: finished,
			cards,
		});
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
		expect(dailyOf(html)).toContain(t('daily.play'));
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
			true,
			{ daily: today },
		);
		expect(dailyOf(html)).toBeUndefined();
	});
});
