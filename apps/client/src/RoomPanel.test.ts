// The room's panel drawn to HTML, unfolded in a lobby: the player's own row and another person's
// open a dialog, and a bot's doesn't; and each member's level right after their name, in short and
// in words for screen readers, in every language the app ships, and none for a bot or for one whose
// level the room doesn't know.
import {
	LOCALES,
	translator,
	type Locale,
	type RoomConnection,
	type RoomSnapshot,
} from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { GAMES } from './gameHost/registry';
import RoomPanel from './RoomPanel.svelte';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const BOT = '@bot:1';

/** The level chip, its scoped class beside its own. */
const CHIP = /class="chip[\s"]/;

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

/** Luna's room in its lobby: Luna at level 7, Sol whose level it doesn't know, and a bot. */
function room(): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: LUNA,
		contentLocale: 'en',
		players: [
			player(LUNA, 'Luna', { level: 7 }),
			player(SOL, 'Sol', { level: null }),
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

/** Each member's row, as HTML, in the room's order. */
function rowsIn(locale: Locale): string[] {
	const state = { phase: 'in', room: room() } as const;
	const connection = { ...holding(state), state } as unknown as RoomConnection;
	const i18n: I18n = { locale, t: translator(locale), setLocale() {} };
	const html = render(RoomPanel, {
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
	return [...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) => row ?? '');
}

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
});
