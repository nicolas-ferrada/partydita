// The stream page drawn to HTML, in every language the app ships, as the stay stands: waiting, a
// link that no longer works, and the owner's room with its players, nothing on it to press.
import { LOCALES, translator, type RoomSnapshot, type StreamStayState } from '@partydita/core';
import type { RoomPlayer, RoomView } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import StreamPage from './StreamPage.svelte';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const CARO = 'p-caro';
const BOT = '@bot:1';

const player = (id: string, name: string, extra: Partial<RoomPlayer> = {}): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 3,
	...extra,
});

/**
 * Luna's room, as her stream screen watches it: Sol hosts it and streams, Caro is away, and a bot
 * plays too.
 */
function room(): RoomSnapshot {
	const view = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: SOL,
		contentLocale: 'en',
		players: [
			player(SOL, 'Sol', { live: true }),
			player(LUNA, 'Luna', { level: 12 }),
			player(CARO, 'Caro'),
			player(BOT, 'Pixel', { platform: 'bot', level: null }),
		],
		selectedGame: null,
		game: null,
		lastResult: null,
	} as unknown as RoomView;
	return { you: LUNA, seq: 7, view, private: null, online: [LUNA, SOL], watch: true };
}

/** A store that holds `state`, as the stay does. */
const holding = (state: StreamStayState) => ({
	subscribe(run: (state: StreamStayState) => void) {
		run(state);
		return () => {};
	},
});

const draw = (locale: (typeof LOCALES)[number], state: StreamStayState): string =>
	render(StreamPage, { props: { t: translator(locale), stay: holding(state) } }).body;

/** How many times `part` shows in `html`. */
const count = (html: string, part: string): number => html.split(part).length - 1;

describe.each(LOCALES)('the stream page in %s', (locale) => {
	const t = translator(locale);

	it('says the app’s name and that it waits for the game, while it waits', () => {
		const html = draw(locale, { phase: 'waiting' });
		expect(html).toContain('data-stream="waiting"');
		expect(html).toContain(t('app.name'));
		expect(html).toContain(t('stream.waiting'));
		expect(html).not.toContain(t('stream.badLink'));
	});

	it('says the link no longer works, and how to get a new one', () => {
		const html = draw(locale, { phase: 'bad_link' });
		expect(html).toContain('data-stream="bad_link"');
		expect(html).toContain(t('app.name'));
		expect(html).toContain(t('stream.badLink'));
		expect(html).not.toContain(t('stream.waiting'));
	});

	it('lists the room’s players in its order, the host’s crown, who’s away and who’s live', () => {
		const html = draw(locale, { phase: 'in', room: room() });
		expect(html).toContain('data-stream="in"');
		const names = ['Sol', 'Luna', 'Caro', 'Pixel'].map((name) =>
			html.indexOf(`<span class="name`, html.indexOf(t('avatar.label', { name }))),
		);
		expect(names.every((at) => at > 0)).toBe(true);
		expect([...names].sort((a, b) => a - b)).toEqual(names);
		expect(count(html, 'class="crown')).toBe(1);
		expect(html.indexOf('class="crown')).toBeLessThan(
			html.indexOf(t('avatar.label', { name: 'Luna' })),
		);
		// Caro is away; the bot never is.
		expect(count(html, 'away')).toBe(2);
		expect(html.indexOf('away')).toBeGreaterThan(html.indexOf(t('avatar.label', { name: 'Luna' })));
		expect(count(html, t('live.memberLabel', { name: 'Sol' }))).toBe(1);
		expect(html).not.toContain(t('live.memberLabel', { name: 'Luna' }));
		expect(html).toContain(t('stream.waiting'));
		expect(html).not.toContain(t('app.name'));
	});

	it.each<[string, StreamStayState]>([
		['waiting', { phase: 'waiting' }],
		['a bad link', { phase: 'bad_link' }],
		['in the room', { phase: 'in', room: room() }],
	])('has nothing to press or focus, %s', (_name, state) => {
		const html = draw(locale, state);
		expect(html).not.toMatch(/<(button|a|input|select|textarea)[\s>]/);
		expect(html).not.toContain('tabindex');
	});
});
