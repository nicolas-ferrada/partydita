// The Zapping's lobby drawn to HTML from fake snapshots of the room's lobby, laid out as the game's
// world: the host sets its four options that matter most from chips, the games' one opening the
// games to turn on and off, with the double last round closed under "More settings", and starts it
// from the foot; everyone else reads the same chips and waits for the host; a public room, which
// always plays it at its defaults, shows none of them, but the wheel of the games its match may
// bring, with how the match plays under it, and anyone seated starts it; everyone sees who's in the
// room.
import {
	FORGETFUL,
	localeName,
	namesList,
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

	it('says how many the games on need, with "Start" off, while the room has fewer, and how to get there', () => {
		const games = ['twenty_one', 'doodle_chain'];
		const picked = { id: SHUFFLE, options: { ...HELD, games } };
		const withBot = lobbyOf('p-sol', { selected: picked });
		// Sol and Luna alone: the 21 alone would come up.
		const two = { ...withBot, members: withBot.members.filter((each) => !each.bot) };
		const fewest = t('lobby.fewest', { count: 3 });
		const html = draw(two);
		expect(html).toContain(fewest);
		// Why "Start" is off, in a word under it: the whole line goes under the options.
		expect(html).toMatch(
			new RegExp(`disabled[^>]*>\\s*kit\\.start[\\s\\S]*${t('lobby.fewShort')}`),
		);
		// Everyone else still reads who starts it, not the host's way out.
		expect(
			draw({
				...two,
				mayStart: false,
				members: two.members.map((m) => ({ ...m, you: m.id === 'p-luna' })),
			}),
		).not.toContain(fewest);
		// The bot makes three; with every game on, two can start it.
		for (const enough of [withBot, { ...two, selected: { id: SHUFFLE, options: HELD } }]) {
			const ready = draw(enough);
			expect(ready).not.toContain(fewest);
			expect(ready).not.toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
		}
		// Luna away: she wouldn't play.
		const away = {
			...withBot,
			members: withBot.members.map((m) => (m.id === 'p-luna' ? { ...m, away: true } : m)),
		};
		expect(draw(away)).toContain(fewest);
	});

	it('shows a public room, which always plays it at its defaults, none of its options, and lets anyone seated start it, but add no bot', () => {
		for (const you of ['p-sol', 'p-luna']) {
			const html = draw(lobbyOf(you, { mayStart: true, public: true }));
			expect(chipsOf(html)).toEqual([]);
			expect(html).not.toContain(kit('kit.moreSettings'));
			expect(html).not.toContain(t('description'));
			expect(html).not.toContain(`>${kit('kit.rules')}<`);
			expect(html).toContain(kit('kit.start'));
			expect(html).not.toContain(kit('kit.waitPlayer'));
			expect(html).not.toContain(kit('lobby.pickedBy', { name: 'Sol' }));
			expect(html).not.toContain(kit('lobby.addBot'));
		}
	});

	it('shows the audience of a public room none of its options either, and that they wait for a player', () => {
		const html = draw(lobbyOf('p-sky', { mayStart: false, public: true }));
		expect(chipsOf(html)).toEqual([]);
		expect(html).toContain(kit('kit.waitPlayer'));
		expect(html).not.toContain(kit('kit.start'));
		expect(html).not.toContain(kit('lobby.addBot'));
	});

	describe('in a public room, the wheel', () => {
		/** The room's lobby in a public room, holding the Zapping with `options` over the normal pace's. */
		const publicLobby = (you: string, options: Partial<ShuffleOptions> = {}): LobbySnapshot =>
			lobbyOf(you, {
				mayStart: you !== 'p-sky',
				public: true,
				selected: { id: SHUFFLE, options: { ...HELD, ...options } },
			});

		/** The games whose pictures the wheel carries, in its order. */
		const onWheel = (html: string): string[] =>
			[...html.matchAll(/data-game="([^"]+)"/g)].map(([, id]) => id ?? '');

		/** The wheel, as screen readers hear it. */
		const wheelOf = (html: string): string | undefined =>
			html.match(/<div class="wheel[^"]*" role="img" aria-label="([^"]*)"/)?.[1];

		it('carries every game its match may bring, each with its picture, for anyone in it', () => {
			for (const you of ['p-sol', 'p-luna', 'p-sky']) {
				expect(onWheel(draw(publicLobby(you))), you).toEqual([...SHUFFLE_WHEEL]);
			}
		});

		it('is heard once, as the games it holds, in the language on screen', () => {
			const names = (locale: 'en' | 'es') =>
				SHUFFLE_WHEEL.map((id) => gamesOf(locale).name(id) ?? id);
			expect(wheelOf(draw(publicLobby('p-luna')))).toBe(
				t('lobby.wheelGames', { games: namesList(names('en'), t('and')) }),
			);
			const spanish = translatorOf(es);
			expect(wheelOf(draw(publicLobby('p-luna'), spanish, gamesOf('es')))).toBe(
				spanish('lobby.wheelGames', { games: namesList(names('es'), spanish('and')) }),
			);
		});

		it('carries only the games the room holds, in the wheel’s order', () => {
			const html = draw(publicLobby('p-luna', { games: ['quiz', 'rate'] }));
			expect(onWheel(html)).toEqual(['rate', 'quiz']);
		});

		it('says under it how the match plays, from the options the room holds', () => {
			expect(draw(publicLobby('p-luna'))).toContain(`>${t('lobby.wheelDouble', { count: 5 })}<`);
			const short = draw(publicLobby('p-luna', { stages: 3, doubleLast: false }));
			expect(short).toContain(`>${t('lobby.wheel', { count: 3 })}<`);
			expect(short).not.toContain(t('lobby.wheelDouble', { count: 3 }));
			expect(draw(publicLobby('p-luna'), translatorOf(es))).toContain(
				`>${translatorOf(es)('lobby.wheelDouble', { count: 5 })}<`,
			);
		});

		it('shows nowhere else: not in a room of the player’s own, nor where the app hands it no other games', () => {
			for (const html of [draw(lobbyOf('p-sol')), draw(lobbyOf('p-luna'))]) {
				expect(wheelOf(html)).toBeUndefined();
				expect(html).not.toContain(t('lobby.wheelDouble', { count: 5 }));
			}
			expect(wheelOf(draw(publicLobby('p-luna'), t, null))).toBeUndefined();
		});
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
