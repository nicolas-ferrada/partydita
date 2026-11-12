// Friends drawn to HTML: in no room, titled "Play with friends"; in one, headed by the room's
// label over its code, or the live chip in the label's place while anyone streams, which screen
// readers still hear, then "Leave", small, with its icon, and "Close"; named for screen readers by
// the room's code; what its holder puts in it, under its head.
import {
	LOCALES,
	translator,
	type Locale,
	type RoomConnection,
	type RoomConnectionState,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Friends from './Friends.svelte';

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

/** Luna's room in its lobby, with Sol; those in `live` streaming. */
function room(live: readonly string[] = []): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: LUNA,
		contentLocale: 'en',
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
	return { you: LUNA, seq: 7, view, private: null, online: [LUNA, SOL] };
}

/** Friends as HTML, in the room where `state` says, or in none, and no comments. */
function friendsIn(locale: Locale, state?: RoomConnectionState): string {
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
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
				connection: connection as unknown as RoomConnection,
			},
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

describe('Friends in no room', () => {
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

	it('keeps the room’s head while the room opens', () => {
		const html = friendsIn('en', { phase: 'connecting' });
		expect(headOf(html)).toContain('QX7P');
		expect(headOf(html)).toContain(translator('en')('room.leave'));
	});
});
