// The audience's card over a real stay in the room, its socket faked: the points as the `welcome`
// and each `audience_me` give them, and "Watch from the audience", whose `welcome` after it shows
// the card.
import {
	createRoomConnection,
	LOCALES,
	translator,
	type Locale,
	type OpenSocket,
	type RoomConnection,
	type RoomSession,
	type Timers,
} from '@partydita/core';
import type { RoomPlayer, RoomRef, RoomView, Welcome } from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { createMoveToAudience } from './audienceAsks';
import AudienceCard from './AudienceCard.svelte';

const LUNA = 'p-5b0f3c2e';
const BETO = 'p-9e4a1b77';
const ROOM: RoomRef = { roomId: 'a3f9'.repeat(16), code: 'KMRT' };
const SERVER_TIME = Date.UTC(2026, 10, 10, 20);

const player = (id: string, name: string): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 1,
});

/** Luna's room, with Beto in it or not. */
function view(seq: number, withBeto: boolean): RoomView {
	return {
		id: ROOM.roomId,
		code: ROOM.code,
		seq,
		step: 0,
		hostId: LUNA,
		players: withBeto ? [player(LUNA, 'Luna'), player(BETO, 'Beto')] : [player(LUNA, 'Luna')],
		contentLocale: 'en',
		selectedGame: null,
		game: null,
		lastResult: null,
		session: { played: 0, since: null, awardsFrom: 5 },
		audience: {
			top: [],
			last: null,
			invite: null,
			first: false,
			count: withBeto ? 0 : 1,
			hands: [],
			seats: 1,
			hostPicks: false,
		},
	};
}

/** The room's `welcome` to Beto: as a member, or in its audience with his points. */
function welcome(seq: number, points?: number): Welcome {
	return {
		t: 'welcome',
		you: BETO,
		seq,
		serverTime: SERVER_TIME,
		view: view(seq, points === undefined),
		private: null,
		online: points === undefined ? [LUNA, BETO] : [LUNA],
		...(points === undefined ? {} : { audience: { points } }),
	};
}

/** Timers that never run: nothing here waits on them. */
const NO_TIMERS: Timers = { setTimeout: () => 0, clearTimeout: () => {} };

/** Lets the calls on their way settle. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Beto's stay in Luna's room, its socket opened, and what he sends on it. */
async function setUp() {
	const sent: { readonly t: string; readonly type?: string; readonly cid?: string }[] = [];
	let receive: (message: object) => void = () => {};
	const openSocket: OpenSocket = (_path, events) => {
		receive = (message) => events.message(JSON.stringify(message));
		queueMicrotask(() => events.open());
		return {
			send: (data) => sent.push(JSON.parse(data) as (typeof sent)[number]),
			close: () => {},
		};
	};
	const session = {
		state: null,
		renewBeforeTicket: () => Promise.resolve(true),
		send: () => Promise.resolve({ ticket: 'tkt' }),
	} as unknown as RoomSession;
	const connection: RoomConnection = createRoomConnection({
		room: ROOM,
		session,
		platform: 'web',
		openSocket,
		timers: NO_TIMERS,
		now: () => 0,
		random: () => 0,
	});
	await settle();
	await settle();
	return { connection, sent, receive: (message: object) => receive(message) };
}

/**
 * The audience's card over the stay as the room's panel gives it the room, as HTML: nothing while
 * the stay has no room with the player in its audience.
 */
function cardOver(connection: RoomConnection, locale: Locale): string {
	const { state } = connection;
	if (!('room' in state) || state.room.audience === undefined) return '';
	const i18n: I18n = { locale, offered: LOCALES, t: translator(locale), setLocale() {} };
	return render(AudienceCard, { props: { i18n, connection, room: state.room } }).body;
}

describe('the audience’s card over the stay', () => {
	it.each(LOCALES)(
		'shows the points as the welcome and each audience_me give them, in %s',
		async (locale) => {
			const t = translator(locale);
			const { connection, receive } = await setUp();
			receive(welcome(3, 40));
			expect(cardOver(connection, locale)).toContain(`>${t('inAudience.points', { points: 40 })}<`);
			receive({ t: 'audience_me', points: 55 });
			expect(cardOver(connection, locale)).toContain(`>${t('inAudience.points', { points: 55 })}<`);
			receive({ t: 'audience_me', points: 1210 });
			expect(cardOver(connection, locale)).toContain(
				`>${t('inAudience.points', { points: 1210 })}<`,
			);
		},
	);

	it('"Watch from the audience" sends room.to_audience, and the welcome that follows shows the card', async () => {
		const t = translator('en');
		const { connection, sent, receive } = await setUp();
		receive(welcome(3));
		expect(cardOver(connection, 'en')).not.toContain(t('inAudience.title'));

		let moved = 0;
		const move = createMoveToAudience({
			act: (action) => connection.act(action),
			onMoved: () => (moved += 1),
		});
		move.move();
		const asked = sent.find((message) => message.t === 'act');
		expect(asked?.type).toBe('room.to_audience');

		receive({
			t: 'state',
			seq: 4,
			cid: asked?.cid,
			by: BETO,
			events: [{ type: 'player_left', data: { id: BETO, reason: 'audience' } }],
			view: view(4, false),
		});
		await settle();
		expect(moved).toBe(1);

		receive(welcome(4, 0));
		const html = cardOver(connection, 'en');
		expect(html).toContain(`>${t('inAudience.title')}</h3>`);
		expect(html).toContain(`>${t('inAudience.points', { points: 0 })}</span>`);
	});
});
