// The room's panel drawn to HTML, unfolded in a lobby: the player's own row and another person's
// open a dialog, and a bot's doesn't; each member's level right after their name, in short and in
// words for screen readers, in every language the app ships, and none for a bot or for one whose
// level the room doesn't know; while anyone streams, the LIVE chip on the streamer's row and the
// room's mark in its first line, each with its words for screen readers; and to a player in the
// room's audience, who's in it with nothing to open, and the audience's card as the view says.
import {
	LOCALES,
	translator,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import {
	AUDIENCE_INVITE_MS,
	type RoomAudience,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { GAMES } from './gameHost/registry';
import RoomPanel from './RoomPanel.svelte';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const BOT = '@bot:1';
const BETO = 'p-beto';
/** The server's clock as the panel reads it. */
const NOW = Date.UTC(2026, 10, 10, 20);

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
function panelIn(locale: Locale, state: RoomConnectionState): string {
	const clock = { now: () => NOW };
	const connection = { ...holding(state), state, clock } as unknown as RoomConnection;
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
	return render(RoomPanel, {
		props: {
			i18n,
			room: { roomId: 'room-8c1f2e', code: 'QX7P' },
			connection,
			games: GAMES,
			unfolded: { ...holding(true), setOpen() {} },
			invite: undefined,
			profile: { ...holding(undefined), note: undefined },
			lastRoom: { of: () => undefined },
			onMember() {},
			onProfile() {},
			onLeave() {},
			onLeaveNow() {},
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

	/** The audience's card, as HTML. */
	const cardIn = (html: string): string =>
		/<section class="card[^"]*"[^>]*>(.*?)<\/section>/s.exec(html)?.[1] ?? '';

	/** A button whose text ends with `text`, after any icon. */
	const button = (text: string) =>
		new RegExp(`<button[^>]*>(?:<svg.*?</svg>)?\\s*${text}\\s*</button>`, 's');

	/** Whether the button whose text ends with `text` can't be pressed. */
	const dimmed = (html: string, text: string): boolean =>
		new RegExp(`<button[^>]*disabled[^>]*>(?:<svg.*?</svg>)?\\s*${text}\\s*</button>`, 's').test(
			html,
		);

	it('shows who’s in the room with nothing to open, and no "Invite"', () => {
		const t = translator('en');
		const html = audienceIn('en', inAudience());
		const rows = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) => row ?? '');
		expect(rows).toHaveLength(3);
		expect(rows.join('')).toContain('Luna');
		for (const row of rows) expect(row).not.toContain('<button');
		expect(html).toContain('aria-controls');
		expect(html).not.toMatch(button(t('room.invite')));
	});

	it.each(LOCALES)(
		'shows the card with the player’s points as the room sent them, in %s',
		(locale) => {
			const t = translator(locale);
			const card = cardIn(audienceIn(locale, inAudience({}, { points: 1250 })));
			expect(card).toContain(`>${t('inAudience.title')}</h3>`);
			expect(card).toContain(`>${t('inAudience.vote')}</p>`);
			expect(card).toContain(`>${t('inAudience.points', { points: 1250 })}</p>`);
			expect(card).toMatch(button(t('inAudience.play')));
			expect(dimmed(card, t('inAudience.play'))).toBe(false);
		},
	);

	it('says that a full room seats nobody where the audience takes the seats, under a button that can’t be pressed', () => {
		const t = translator('en');
		const card = cardIn(audienceIn('en', inAudience({ seats: 0 })));
		expect(dimmed(card, t('inAudience.play'))).toBe(true);
		expect(card).toContain(`>${t('inAudience.full')}</p>`);
	});

	it('raises the hand where the host picks, the room full or not', () => {
		const t = translator('en');
		const full = cardIn(audienceIn('en', inAudience({ hostPicks: true, seats: 0 })));
		expect(dimmed(full, t('inAudience.play'))).toBe(false);
		expect(full).toContain(`>${t('inAudience.full')}</p>`);
		const free = cardIn(audienceIn('en', inAudience({ hostPicks: true })));
		expect(free).toMatch(button(t('inAudience.play')));
		expect(free).not.toContain(t('inAudience.full'));
	});

	it.each(LOCALES)(
		'says the player asked to play while the view holds their hand, with "Cancel", in %s',
		(locale) => {
			const t = translator(locale);
			const hands = [{ id: BETO, name: 'Beto', avatar: null }];
			const card = cardIn(audienceIn(locale, inAudience({ hostPicks: true, seats: 0, hands })));
			expect(card).toContain(`>${t('inAudience.asked')}</p>`);
			expect(card).toMatch(button(t('inAudience.cancel')));
			expect(card).not.toMatch(button(t('inAudience.play')));
			expect(card).not.toContain(t('inAudience.full'));
		},
	);

	it.each(LOCALES)('says nobody is playing where no person is a member, in %s', (locale) => {
		const t = translator(locale);
		const card = cardIn(audienceIn(locale, inAudience({}, { players: [] })));
		expect(card).toContain(`>${t('inAudience.nobody')}</p>`);
		expect(card).toMatch(button(t('inAudience.play')));
	});

	it.each(LOCALES)(
		'shows the host’s invitation to the player while it lasts, as a status, in %s',
		(locale) => {
			const t = translator(locale);
			const fresh = inAudience({ invite: { id: BETO, name: 'Beto', at: NOW - 1_000 } });
			const card = cardIn(audienceIn(locale, fresh));
			expect(card).toMatch(
				new RegExp(`<p class="invited said[^"]*" role="status">.*${t('inAudience.invited')}`, 's'),
			);
			expect(card).toMatch(button(t('inAudience.decline')));
			expect(card).toMatch(button(t('inAudience.accept')));
		},
	);

	it('shows no invitation once it’s over, nor one to someone else, but keeps the status there for the next', () => {
		const t = translator('en');
		const stale = inAudience({
			invite: { id: BETO, name: 'Beto', at: NOW - AUDIENCE_INVITE_MS },
		});
		const other = inAudience({ invite: { id: SOL, name: 'Sol', at: NOW } });
		for (const snapshot of [stale, other]) {
			const card = cardIn(audienceIn('en', snapshot));
			expect(card).not.toContain(t('inAudience.invited'));
			expect(card).not.toMatch(button(t('inAudience.accept')));
			expect(card).toMatch(/<p class="invited[^"]*" role="status">\s*<\/p>/);
		}
	});

	it('shows no card to a member', () => {
		const t = translator('en');
		expect(inRoomIn('en')).not.toContain(t('inAudience.title'));
	});
});
