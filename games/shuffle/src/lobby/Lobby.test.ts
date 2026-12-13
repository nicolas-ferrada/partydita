// The Zapping's lobby drawn to HTML from fake snapshots of the room's lobby, laid out as the game's
// world: the host sets its four options that matter most from chips, the games' one opening the
// games to turn on and off, with the double last round closed under "More settings", and starts it
// from the foot; everyone else reads the same chips and waits for the host; in a public room, anyone
// seated starts it, and reads its chips locked; everyone sees who's in the room.
import {
	FORGETFUL,
	ICONS,
	localeName,
	type LobbyContext,
	type LobbyMember,
	type LobbySnapshot,
	type OtherGames,
} from '@partydita/game-kit';
import { SHUFFLE_WHEEL, type ShuffleOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { gamesOf, kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Lobby from './Lobby.svelte';
import { FEWEST_GAMES, SHUFFLE } from './options';

const t = translatorOf(en);

/** The Zapping's options as the room holds them at the normal pace, defaults filled in. */
const HELD: ShuffleOptions = { stages: 5, games: [], doubleLast: true };

const member = (id: string, name: string, extra: Partial<LobbyMember> = {}): LobbyMember => ({
	id,
	name,
	avatar: 'p:rocket',
	host: false,
	away: false,
	watching: false,
	you: false,
	bot: false,
	level: null,
	...extra,
});

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, the Zapping picked, in Spanish. */
function lobbyOf(
	you: string,
	{
		selected = { id: SHUFFLE, options: HELD },
		contentLocale = 'es',
		bots = { more: true, watch: false },
		// Sol hosts a room that isn't public: Sol alone may start. A public room has no host.
		mayStart = you === 'p-sol',
		...room
	}: Partial<LobbySnapshot> = {},
): LobbySnapshot {
	const members = [
		member('p-sol', 'Sol', { host: room.public !== true }),
		member('p-luna', 'Luna'),
		member('@bot:1', 'Robotina', { bot: true }),
	].map((each) => ({ ...each, you: each.id === you }));
	return {
		contentLocales: ['es', 'en'],
		...room,
		selected,
		contentLocale,
		members,
		bots,
		mayStart,
	};
}

/**
 * The lobby's context, with the room fixed at `lobby`, sending nothing anywhere, and the app's other
 * games `games`, or none at all for null.
 */
function contextOf(
	lobby: LobbySnapshot,
	texts = t,
	games: OtherGames | null = gamesOf('en'),
): LobbyContext<typeof en> {
	return {
		room: {
			subscribe(run) {
				run(lobby);
				return () => {};
			},
			state: lobby,
		},
		act: () => new Promise(() => {}),
		t: texts,
		kit,
		memory: FORGETFUL,
		claimBack: () => () => {},
		...(games ? { games } : {}),
	};
}

/** The lobby's HTML, without the markers Svelte leaves for hydration. */
const draw = (lobby: LobbySnapshot, texts = t, games?: OtherGames | null): string =>
	render(Lobby, { props: { context: contextOf(lobby, texts, games) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** Each option's chip, as its words read: its name, then what the room holds. */
const chipsOf = (html: string): string[] =>
	[...html.matchAll(/<(button|div)[^>]*class="chip\b[^"]*"[^>]*>(.*?)<\/\1>/gs)].map(
		([, , inner]) =>
			(inner ?? '')
				.replace(/<svg.*?<\/svg>/gs, '')
				.replace(/<[^>]+>/g, ' ')
				.replace(/\s+/g, ' ')
				.trim(),
	);

/** The pace's chip as it reads for the pace named `name`, about `minutes` long. */
const paceChip = (name: string, minutes: number): string =>
	`${kit('kit.pace')} ${kit('kit.paceIs', { pace: name, length: kit('kit.minutes', { minutes }) })}`;

/** The pace's chip as it reads when the room's options match no pace. */
const CUSTOM = `${kit('kit.pace')} ${kit('kit.custom')}`;

/** The games' chip as it reads with `count` of `total` on. */
const someGames = (count: number, total: number): string =>
	`${t('option.gamesShort')} ${t('option.someGames', { count, total })}`;

/** The chips as the room holds the normal pace, in Spanish, every game of the wheel on. */
const CHIPS = [
	paceChip(kit('kit.normal'), 5),
	`${kit('kit.gameLanguage')} ${localeName('es')}`,
	`${t('option.stages')} 5`,
	`${t('option.gamesShort')} ${t('option.allGames')}`,
];

const holding = (options: Partial<ShuffleOptions>, you = 'p-sol') =>
	lobbyOf(you, { selected: { id: SHUFFLE, options: { ...HELD, ...options } } });

describe('the Zapping’s lobby', () => {
	it('lets the host set its four options that matter most from chips, and start it from the foot', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(chipsOf(html)).toEqual(CHIPS);
		expect(html.match(/<button[^>]*class="chip[^"]*"[^>]*aria-expanded="false"/g)).toHaveLength(4);
		expect(html).toContain(kit('kit.start'));
		expect(html).not.toContain(t('lobby.pickGame'));
	});

	it('says the pace every option of which the room holds', () => {
		const quick = chipsOf(draw(holding({ stages: 2, doubleLast: false })));
		expect(quick[0]).toBe(paceChip(kit('kit.quick'), 2));
		expect(quick[2]).toBe(`${t('option.stages')} 2`);
		expect(chipsOf(draw(holding({ stages: 10 })))[0]).toBe(paceChip(kit('kit.long'), 10));
		// Every game the app has, listed, is all of them.
		expect(chipsOf(draw(holding({ games: [...SHUFFLE_WHEEL] })))).toEqual(CHIPS);
	});

	it('says "Custom" for the pace when the room’s options match none', () => {
		for (const options of [
			{ stages: 8 },
			{ doubleLast: false },
			{ games: ['quiz', 'rate'] },
			{ stages: 2, games: [], doubleLast: true },
		]) {
			expect(chipsOf(draw(holding(options)))[0], JSON.stringify(options)).toBe(CUSTOM);
		}
	});

	it('shows a public room’s match as the room holds it, as one no pace sets, for anyone seated', () => {
		const short = { stages: 3, games: ['quiz', 'tutti_frutti', 'impostor'], doubleLast: true };
		const html = draw(
			lobbyOf('p-luna', {
				selected: { id: SHUFFLE, options: short },
				mayStart: true,
				public: true,
				localeFixed: true,
			}),
		);
		expect(chipsOf(html)).toEqual([
			CUSTOM,
			CHIPS[1],
			`${t('option.stages')} 3`,
			someGames(3, SHUFFLE_WHEEL.length),
		]);
		// Its chips show their lock, and change nothing.
		expect(html.match(/<button[^>]*class="chip[^"]*"[^>]*aria-disabled="true"/g)).toHaveLength(4);
	});

	it('says how many of the games of the wheel the app has the room holds on', () => {
		const three = holding({ games: ['rate', 'quiz', 'dilemma'] });
		expect(chipsOf(draw(three))[3]).toBe(someGames(3, SHUFFLE_WHEEL.length));
		const some = gamesOf('en', ['impostor', 'rate', 'quiz']);
		expect(chipsOf(draw(holding({ games: ['rate', 'quiz'] }), t, some))[3]).toBe(someGames(2, 3));
	});

	it('keeps the games to turn on and off closed until the host opens their chip', () => {
		const html = draw(lobbyOf('p-sol'));
		const games = gamesOf('en');
		expect(html).not.toContain(t('option.games', { min: FEWEST_GAMES }));
		for (const id of SHUFFLE_WHEEL) expect(html, id).not.toContain(games.name(id));
	});

	it('offers no games’ chip where the app has fewer than two of the wheel’s', () => {
		const chips = chipsOf(draw(lobbyOf('p-sol'), t, gamesOf('en', ['quiz'])));
		expect(chips).toHaveLength(3);
		expect(chips[2]).toBe(CHIPS[2]);
	});

	it('says the game’s language in its own name, outside the pace', () => {
		const chips = chipsOf(draw(lobbyOf('p-sol', { contentLocale: 'en' })));
		expect(chips[0]).toBe(CHIPS[0]);
		expect(chips[1]).toBe(`${kit('kit.gameLanguage')} ${localeName('en')}`);
	});

	it('keeps the rest closed under "More settings" until the host opens it', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toMatch(
			/aria-expanded="false"[^>]*>\s*<span class="title[^"]*">kit\.moreSettings</,
		);
		expect(html).not.toContain(t('option.doubleLast'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const html = draw(lobbyOf('p-sol', { selected: null }));
		expect(html).toContain(t('lobby.pickGame'));
		expect(chipsOf(html)).toEqual([kit('kit.pace'), CHIPS[1]]);
		expect(html).not.toContain(kit('kit.moreSettings'));
		expect(html).toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
	});

	it('lets anyone seated in a public room, which has no host, start it, but change no option and add no bot', () => {
		for (const you of ['p-sol', 'p-luna']) {
			const html = draw(lobbyOf(you, { mayStart: true, public: true, localeFixed: true }));
			expect(chipsOf(html)).toEqual(CHIPS);
			// The room always plays the normal Zapping: each chip shows a lock, and a press says why.
			expect(html.match(/<button[^>]*class="chip[^"]*"[^>]*aria-disabled="true"/g)).toHaveLength(4);
			expect(html.split(`hidden="">${t('option.fixed')}</p>`)).toHaveLength(4);
			expect(html).toContain(kit('kit.start'));
			expect(html).not.toContain(kit('kit.moreSettings'));
			expect(html).not.toContain(kit('kit.waitPlayer'));
			expect(html).not.toContain(kit('lobby.pickedBy', { name: 'Sol' }));
			expect(html).not.toContain(kit('lobby.addBot'));
			// The language stays the room's, as ever: its chip says so.
			expect(html).toContain(ICONS.lock.d);
			expect(html).toContain(`hidden="">${kit('kit.gameLanguageFixed')}</p>`);
		}
		// In a room of their own, the host picks it as ever.
		const own = draw(lobbyOf('p-sol'));
		expect(own).not.toContain(ICONS.lock.d);
		expect(own).not.toContain(kit('kit.gameLanguageFixed'));
		expect(own).not.toContain(t('option.fixed'));
	});
	it('gives the audience of a public room the chips to read, and nothing to press', () => {
		const html = draw(lobbyOf('p-sky', { mayStart: false, public: true, localeFixed: true }));
		expect(chipsOf(html)).toEqual(CHIPS);
		expect(html).not.toMatch(/<button[^>]*class="chip/);
		expect(html).toContain(kit('kit.waitPlayer'));
		expect(html).not.toContain(kit('kit.start'));
		expect(html).not.toContain(kit('lobby.addBot'));
		expect(html).not.toContain(ICONS.lock.d);
		expect(html).not.toContain(kit('kit.gameLanguageFixed'));
		expect(html).not.toContain(t('option.fixed'));
	});

	it('shows everyone else the same four chips, with nothing to press, and that they wait for the host', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(chipsOf(html)).toEqual(CHIPS);
		expect(html.match(/<div class="chip still[^"]*"/g)).toHaveLength(4);
		expect(html).not.toMatch(/<button[^>]*class="chip/);
		expect(html).toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(html).not.toContain(kit('kit.start'));
		expect(html).not.toContain(kit('kit.moreSettings'));
	});

	it('shows everyone else "Custom" when the room’s options match no pace', () => {
		expect(chipsOf(draw(holding({ stages: 12 }, 'p-luna')))[0]).toBe(CUSTOM);
	});

	it('says the game’s line, with its rules behind the "?", in each language', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(html).toContain(t('description'));
		expect(html).toContain(`>${kit('kit.rules')}<`);
		expect(draw(lobbyOf('p-luna'), translatorOf(es))).toContain(es.description);
	});

	it('counts who’s in the room, with the host’s way to add a bot', () => {
		const hosting = draw(lobbyOf('p-sol'));
		expect(hosting).toContain(kit('lobby.count', { count: 3 }));
		expect(hosting).toContain(kit('lobby.addBot'));
		const waiting = draw(lobbyOf('p-luna'));
		expect(waiting).not.toContain(kit('lobby.addBot'));
	});

	it('still opens where the app hands it no other games, with no games’ chip', () => {
		const chips = chipsOf(draw(lobbyOf('p-sol'), t, null));
		expect(chips).toHaveLength(3);
		expect(chips[0]).toContain(kit('kit.pace'));
	});
});
