// Friends drawn to HTML: where home couldn't come, titled "Play with friends"; in a room, headed by
// the room's label over its code, or the live chip in the label's place while anyone streams, which
// screen readers still hear, and a public room's mark after either, heard before the code, then
// "Leave", small, with its icon, where it goes anywhere new, and
// "Close"; named for screen readers by the room's code; why the player was taken home, and what its
// holder puts in it, under its head.
import {
	LOCALES,
	translator,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { ICONS, type I18n } from '@partydita/ui';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Friends from './Friends.svelte';
import type { Way } from './rooms';

const LUNA = 'p-luna';
const SOL = 'p-sol';

const HELD = createRawSnippet(() => ({ render: () => '<p class="held">What it holds</p>' }));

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

/** Luna's room in its lobby, with Sol, here unless `away`; those in `live` streaming; public or not. */
function room(live: readonly string[] = [], away = false, isPublic = false): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: LUNA,
		contentLocale: 'en',
		...(isPublic ? { public: true } : {}),
		players: [
			player(LUNA, 'Luna', live.includes(LUNA) ? { live: true } : {}),
			player(SOL, 'Sol', live.includes(SOL) ? { live: true } : {}),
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
	};
	return { you: LUNA, seq: 7, view, private: null, online: away ? [LUNA] : [LUNA, SOL] };
}

/**
 * Friends as HTML, in the room where `state` says, come to by `way`, or in none, saying `note`, and
 * no comments.
 */
function friendsIn(
	locale: Locale,
	state?: RoomConnectionState,
	{ way = 'code', note }: { readonly way?: Way; readonly note?: string } = {},
): string {
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	const connection = state && {
		subscribe(run: (value: RoomConnectionState) => void) {
			run(state);
			return () => {};
		},
		state,
	};
	return render(Friends, {
		props: {
			i18n,
			room: connection && {
				room: { roomId: 'room-8c1f2e', code: 'QX7P' },
				way,
				connection: connection as unknown as RoomConnection,
			},
			note,
			lastRoom: { of: () => undefined },
			onLeave() {},
			onLeaveNow() {},
			onClose() {},
			children: HELD,
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** The sheet's head, as HTML. */
const headOf = (html: string) =>
	/<div class="head[^"]*">([\s\S]*?)<\/div>\s*<div class="body/.exec(html)?.[1] ?? '';

/** The sheet's own opening tag. */
const sheetOf = (html: string) => /<div[^>]*class="sheet[^"]*"[^>]*>/.exec(html)?.[0] ?? '';

/** What screen readers hear of some HTML: its text, without what's hidden from them. */
const heard = (html: string): string =>
	html
		.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('Friends where home couldn’t come', () => {
	it.each(LOCALES)('is titled "Play with friends", over what it holds, in %s', (locale) => {
		const t = translator(locale);
		const html = friendsIn(locale);
		expect(html).toMatch(new RegExp(`<h2 id="[^"]+"[^>]*>${t('room.title')}</h2>`));
		expect(headOf(html)).not.toContain(t('room.leave'));
		expect(html.indexOf('class="held"')).toBeGreaterThan(html.indexOf('</h2>'));
	});
});

describe('Friends in a room', () => {
	const inRoom = (locale: Locale, live: readonly string[] = []) =>
		friendsIn(locale, { phase: 'in', room: room(live) });

	it.each(LOCALES)('heads it with "Room" over the room’s code, named by both, in %s', (locale) => {
		const t = translator(locale);
		const html = inRoom(locale);
		const head = headOf(html);
		expect(head).toMatch(
			new RegExp(
				`<h2 class="room[^"]*"><span class="label[^"]*">${t('room.label')}</span>\\s*<span class="code[^"]*">QX7P</span></h2>`,
			),
		);
		expect(sheetOf(html)).toContain(`aria-label="${t('bar.room', { code: 'QX7P' })}"`);
	});

	it.each(LOCALES)('puts "Leave", small and secondary, before "Close", in %s', (locale) => {
		const t = translator(locale);
		const head = headOf(inRoom(locale));
		const leave =
			/<button type="button" class="button secondary small[^"]*"[^>]*>(.*?)<\/button>/s.exec(head);
		expect(leave?.[1]).toMatch(
			new RegExp(`<svg[^>]*aria-hidden="true".*</svg>${t('room.leave')}$`, 's'),
		);
		expect(head.indexOf(t('room.leave'))).toBeLessThan(
			head.indexOf(`aria-label="${t('friends.close')}"`),
		);
	});

	it.each(LOCALES)(
		'shows the live chip in the label’s place while anyone streams, in %s',
		(locale) => {
			const t = translator(locale);
			const head = headOf(inRoom(locale, [SOL]));
			expect(head).toMatch(/class="label hidden[^"]*"/);
			expect(head).toMatch(/class="chip live[\s"]/);
			expect(head.search(/class="chip live/)).toBeLessThan(head.indexOf('QX7P'));
			expect(heard(head)).toContain(`${t('room.label')} ${t('live.roomLabel')} QX7P`);
			expect(headOf(inRoom(locale))).not.toMatch(/class="chip live/);
		},
	);

	it.each(LOCALES)(
		'marks a public room after the label, or the live chip, heard before the code, in %s',
		(locale) => {
			const t = translator(locale);
			const mark = /<span class="mark[^"]*"><span class="chip inline/;
			const head = headOf(friendsIn(locale, { phase: 'in', room: room([], false, true) }));
			const at = head.search(mark);
			expect(at).toBeGreaterThan(head.indexOf(t('room.label')));
			const drawn = head.slice(at, head.indexOf('QX7P'));
			expect(drawn).toContain(`d="${ICONS.globe[0]}"`);
			expect(drawn).toContain(`>${t('room.public')}</span>`);
			expect(heard(head)).toContain(`${t('room.label')} ${t('room.public')} QX7P`);
			const live = headOf(friendsIn(locale, { phase: 'in', room: room([SOL], false, true) }));
			expect(live.search(mark)).toBeGreaterThan(live.search(/class="chip live/));
			expect(heard(live)).toContain(
				`${t('room.label')} ${t('live.roomLabel')} ${t('room.public')} QX7P`,
			);
		},
	);

	it('has no public mark in a private room, live or not', () => {
		const t = translator('en');
		for (const live of [[], [SOL]]) {
			const head = headOf(friendsIn('en', { phase: 'in', room: room(live) }));
			expect(head).not.toContain(t('room.public'));
		}
	});

	it('keeps the room’s head while the room opens, and offers "Leave" once the room says who’s in it', () => {
		const html = friendsIn('en', { phase: 'connecting' });
		expect(headOf(html)).toContain('QX7P');
		expect(headOf(html)).not.toContain(translator('en')('room.leave'));
	});

	it('offers no "Leave" to a player alone in the room, where home would be the same, or as empty', () => {
		const t = translator('en');
		const alone = { phase: 'in', room: room([], true) } as const;
		expect(headOf(friendsIn('en', alone))).not.toContain(t('room.leave'));
		expect(headOf(friendsIn('en', alone, { way: 'mine' }))).not.toContain(t('room.leave'));
		const withSol = { phase: 'in', room: room() } as const;
		expect(headOf(friendsIn('en', withSol, { way: 'mine' }))).toContain(t('room.leave'));
	});

	it('offers no "Leave" in the Activity’s room, which home would find again', () => {
		const html = friendsIn('en', { phase: 'in', room: room() }, { way: 'activity' });
		expect(headOf(html)).not.toContain(translator('en')('room.leave'));
	});

	it.each(LOCALES)('says why the player was taken home over what it holds, in %s', (locale) => {
		const t = translator(locale);
		const html = friendsIn(locale, { phase: 'in', room: room() }, { note: t('room.removed') });
		const said = new RegExp(`<p class="note[^"]*" role="alert">${t('room.removed')}</p>`);
		expect(html).toMatch(said);
		expect(html.search(said)).toBeLessThan(html.indexOf('class="held"'));
		expect(friendsIn(locale, { phase: 'in', room: room() })).not.toContain('class="note');
	});
});
