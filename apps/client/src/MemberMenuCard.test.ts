// A member's card drawn to HTML, in English and Spanish, with their card in each place it can be:
// who they are, as the room shows them, then the card's place, loading, failed, its code gone with
// a newer build, shown or not there at all, and at the foot, the choices, the host's rows, blocking
// in danger's words, or anyone's "Report", which are there whatever the card does. And the card's
// call: asked for a player as the menu opens, never for a bot or the audience's seat.
import {
	LOCALES,
	translator,
	type Locale,
	type Platform,
	type RoomConnection,
	type RoomSnapshot,
} from '@partydita/core';
import {
	AUDIENCE_SEAT,
	type ApiRequest,
	type ProfileCard,
	type RoomPlayer,
	type RoomView,
} from '@partydita/protocol';
import type { I18n } from '@partydita/ui';
import { render } from 'svelte/server';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { GAMES } from './gameHost/registry';
import { createMemberCard, type CardPlace, type MemberCard } from './memberCard';
import MemberMenu from './MemberMenu.svelte';
import { levelLine } from './profile/level';
import PlayerCard from './profile/PlayerCard.svelte';

const LUNA = 'p-luna';
const SOL = 'p-sol';
const BOT = '@bot:1';

const player = (id: string, name: string, extra: Partial<RoomPlayer> = {}): RoomPlayer => ({
	id,
	name,
	role: 'player',
	platform: 'web',
	avatar: null,
	character: null,
	level: 7,
	...extra,
});

/** Sol's card, under the name and avatar of Sol's profile, which this room doesn't show. */
const CARD: ProfileCard = {
	user: { id: SOL, name: 'Xolotl', kind: 'user', avatar: 'u:discord1', character: null, level: 7 },
	level: 7,
	founder: true,
	played: 12,
	won: 3,
	favorite: 'quiz',
	games: [{ game: 'quiz', played: 12, won: 3, best: 2710 }],
	achievements: ['first_game'],
};

/** Luna's room in its lobby, with Sol and a bot, Luna its host or not. */
function room(host: boolean): RoomSnapshot {
	const view: RoomView = {
		id: 'room-8c1f2e',
		code: 'QX7P',
		seq: 7,
		step: 0,
		hostId: host ? LUNA : SOL,
		contentLocale: 'en',
		players: [
			player(LUNA, 'Luna'),
			player(SOL, 'Sol'),
			player(BOT, 'Pixel', { platform: 'bot', level: null }),
			player(AUDIENCE_SEAT, 'The audience', { level: null }),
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

/** A store that holds `value`, as the menu reads each of its own. */
const holding = <Value>(value: Value) => ({
	subscribe(run: (value: Value) => void) {
		run(value);
		return () => {};
	},
});

/** A card that stays where it is. */
const staying = (place: CardPlace<typeof PlayerCard>): MemberCard<typeof PlayerCard> => ({
	...holding(place),
	place,
	retry() {},
	stop() {},
});

const t = (locale: Locale) => translator(locale);

const RELOAD: Platform['relaunch'] = {
	available: true,
	label: 'newVersion.reload',
	missingGame: 'newVersion.missingGame',
	run() {},
};

// The menu notes what had the focus as it opens, to give it back: here, nothing had it.
beforeAll(() => {
	vi.stubGlobal('document', { activeElement: null });
});

afterAll(() => {
	vi.unstubAllGlobals();
});

/** The menu of `member` as HTML, with `cardOf` for their card. */
function menuOf(
	cardOf: (member: string) => MemberCard<typeof PlayerCard>,
	{
		locale = 'en',
		host = false,
		member = SOL,
	}: { locale?: Locale; host?: boolean; member?: string },
): string {
	const state = { phase: 'in', room: room(host) } as const;
	const connection = { ...holding(state), state } as unknown as RoomConnection;
	const i18n: I18n = { locale, offered: LOCALES, t: t(locale), setLocale() {} };
	return render(MemberMenu, {
		props: {
			i18n,
			connection,
			member,
			games: GAMES,
			cardOf,
			claimBack: () => () => {},
			relaunch: RELOAD,
			onClose() {},
		},
	}).body.replace(/<!--.*?-->/gs, '');
}

/** The card's choices, the host's rows or anyone's "Report", by their words, in order. */
const CHOICE =
	/<button type="button" class="(?:row|button secondary wide)[^"]*"[^>]*>(.*?)<\/button>/gs;

const choicesIn = (html: string): string[] =>
	[...html.matchAll(CHOICE)].map(([, inside = '']) => inside.replace(/<[^>]+>/g, '').trim());

/** Where the card's place starts, or -1 when there's none, and where the choices start. */
const placeOf = (html: string) => ({
	card: html.indexOf('class="card'),
	choices: html.search(CHOICE),
});

/** The card's heading: the member's name, as the room shows it. */
const NAMED = /<h2 class="name[^"]*"><span class="cut[^"]*">Sol<\/span>/;

describe.each(LOCALES)('a member’s card, in %s', (locale) => {
	const say = t(locale);
	const report = [say('member.report')];
	const hosts = [
		say('member.makeHost'),
		say('member.remove'),
		say('member.block'),
		say('member.report'),
	];

	it('says the card is loading in its place, under who they are, with the host’s choices over it and anyone’s "Report" at the foot', () => {
		for (const host of [false, true]) {
			const html = menuOf(() => staying({ kind: 'loading' }), { locale, host });
			const at = placeOf(html);
			expect(html.search(NAMED)).toBeGreaterThan(-1);
			expect(html.search(NAMED)).toBeLessThan(Math.min(at.card, at.choices));
			expect(html.slice(at.card)).toMatch(
				new RegExp(
					`^class="card[^>]*><p [^>]*role="status"[^>]*>${say('profile.cardLoading')}</p>`,
				),
			);
			if (host) expect(at.choices).toBeLessThan(at.card);
			else expect(at.card).toBeLessThan(at.choices);
			expect(choicesIn(html)).toEqual(host ? hosts : report);
		}
	});

	it('says why the card failed in its place, with "Try again", and keeps the choices', () => {
		const note = { kind: 'note', text: 'failure.offline', retry: true } as const;
		const html = menuOf(() => staying({ kind: 'failed', note }), { locale, host: true });
		const card = html.slice(placeOf(html).card);
		expect(card).toContain(say('failure.offline'));
		expect(card).toContain(say('failure.retry'));
		expect(choicesIn(html)).toEqual(hosts);
	});

	it('says a new version is ready in its place, with the platform’s relaunch, where a newer build took the card’s code away, and keeps the choices', () => {
		const html = menuOf(() => staying({ kind: 'outdated' }), { locale, host: true });
		const card = html.slice(placeOf(html).card);
		expect(card).toContain(say('newVersion.title'));
		expect(card).toContain(say('newVersion.reload'));
		expect(card).not.toContain(say('failure.retry'));
		expect(choicesIn(html)).toEqual(hosts);
	});

	it('shows no card, and says nothing of one, for a member with none, and keeps the choices', () => {
		const html = menuOf(() => staying({ kind: 'none' }), { locale });
		expect(placeOf(html).card).toBe(-1);
		expect(html).not.toContain(say('profile.cardLoading'));
		expect(choicesIn(html)).toEqual(report);
	});

	it('shows the card under the room’s name and avatar, never the card’s own, with the choices after it', () => {
		const html = menuOf(() => staying({ kind: 'shown', card: CARD, view: PlayerCard }), {
			locale,
			host: true,
		});
		const card = html.slice(placeOf(html).card);
		expect(html).toMatch(NAMED);
		// The room's avatar for them, its initial, and the sheet named by the room's name.
		expect(html).toContain('data-initial="S"');
		expect(html).toMatch(/<div[^>]*class="sheet[^"]*"[^>]*aria-label="Sol"/);
		expect(html).not.toContain(CARD.user.name);
		expect(html).not.toContain('<img');
		expect(card).toContain(levelLine({ t: say }, CARD.level));
		expect(card).toContain(say('profile.founder'));
		expect(choicesIn(html)).toEqual(hosts);
	});

	it('gives the host a row for each, opening its question, blocking in danger’s words', () => {
		const html = menuOf(() => staying({ kind: 'none' }), { locale, host: true });
		const rows = [...html.matchAll(/<button type="button" class="row([^"]*)"([^>]*)>/g)];
		expect(rows).toHaveLength(4);
		for (const [, , attributes = ''] of rows)
			expect(attributes).toContain('aria-haspopup="dialog"');
		expect(rows.map(([, classes = '']) => /\bdanger\b/.test(classes))).toEqual([
			false,
			false,
			true,
			false,
		]);
		// Nobody's choice is a filled peach button: a lesser one is the secondary.
		expect(menuOf(() => staying({ kind: 'none' }), { locale })).toMatch(
			new RegExp(`class="button secondary wide[^"]*"[^>]*>${say('member.report')}</button>`),
		);
	});

	it('crowns the host after their name, and says what they are in words', () => {
		const html = menuOf(() => staying({ kind: 'none' }), { locale });
		// Sol hosts the room where Luna doesn't.
		expect(html).toMatch(/<span class="cut[^"]*">Sol<\/span>\s*<span class="crown/);
		expect(html).toContain(`>${say('member.host')}</p>`);
	});
});

describe('the card’s call', () => {
	/** The paths a menu of `member` asks the session for, as it opens. */
	function asked(member: string): string[] {
		const paths: string[] = [];
		const session = {
			send<Response, Code extends string>(request: ApiRequest<Response, Code>) {
				paths.push(request.path);
				return new Promise<Response>(() => {});
			},
		};
		menuOf(
			(id) =>
				createMemberCard({
					member: id,
					session,
					loadView: () => new Promise<typeof PlayerCard>(() => {}),
					version: { checkNow: () => Promise.resolve(false) },
					onMaintenance() {},
				}),
			{ member },
		);
		return paths;
	}

	it('is made for a player as their menu opens', () => {
		expect(asked(SOL)).toEqual([`/api/profile/${SOL}/card`]);
	});

	it.each([
		['a bot', BOT],
		['the audience’s seat', AUDIENCE_SEAT],
	])('is never made for %s', (_, member) => {
		expect(asked(member)).toEqual([]);
	});
});
