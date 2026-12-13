// The Impostor's lobby drawn to HTML from fake snapshots of the room's lobby, laid out as the game's
// world: the host sets its four options that matter most from chips, with the rest closed under
// "More settings", and starts it from the foot; everyone else reads the same chips and waits for the
// host; everyone sees who's in the room.
import {
	FORGETFUL,
	ICONS,
	type GameMemory,
	type LobbyContext,
	type LobbyMember,
	type LobbySnapshot,
} from '@partydita/game-kit';
import { IMPOSTOR_AUTO, IMPOSTOR_AUTO_ROUNDS, type ImpostorOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { englishOf, kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import { categoryName, paceDefaultsOf, regionName } from './choices';
import Lobby from './Lobby.svelte';
import { IMPOSTOR } from './options';
import Rounds from './Rounds.svelte';

const t = englishOf(en);

/** The Impostor's options as the room holds them after the normal pace, from Argentina. */
const HELD: ImpostorOptions = {
	category: 'mix',
	region: 'AR',
	rounds: 0,
	laps: 0,
	turnSec: 0,
	discussionSec: 0,
	voteSec: 30,
	timeScale: 1,
	hideWord: 'auto',
	gamer: false,
};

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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, the Impostor picked. */
function lobbyOf(
	you: string,
	{
		selected = { id: IMPOSTOR, options: HELD },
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
		contentLocale: 'es',
		members,
		bots,
		mayStart,
	};
}

/** The lobby's context, with the room fixed at `lobby`, sending nothing anywhere. */
function contextOf(lobby: LobbySnapshot, memory: GameMemory = FORGETFUL): LobbyContext<typeof en> {
	return {
		room: {
			subscribe(run) {
				run(lobby);
				return () => {};
			},
			state: lobby,
		},
		act: () => new Promise(() => {}),
		t,
		kit,
		memory,
		claimBack: () => () => {},
	};
}

/** The lobby's HTML, without the markers Svelte leaves for hydration. */
const draw = (lobby: LobbySnapshot, memory?: GameMemory): string =>
	render(Lobby, { props: { context: contextOf(lobby, memory) } }).body.replace(/<!--.*?-->/g, '');

/** A memory that holds what a pace left the room holding, as this device kept it. */
const keeping = (defaults: object): GameMemory => ({
	get: (key) => (key === 'pace' ? JSON.stringify(defaults) : undefined),
	set() {},
});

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

/** The chips as the room holds the normal pace, from Argentina. */
const CHIPS = [
	`${kit('kit.pace')} ${kit('kit.paceIs', { pace: kit('kit.normal'), length: kit('kit.minutes', { minutes: 8 }) })}`,
	`${kit('kit.gameLanguage')} Español`,
	`${t('option.category')} ${t(categoryName('mix'))}`,
	`${t('lobby.wordsFrom')} ${t(regionName('AR', 'es'))}`,
];

describe('the Impostor’s lobby', () => {
	it('lets the host set its four options that matter most from chips, and start it from the foot', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(chipsOf(html)).toEqual(CHIPS);
		expect(html.match(/<button[^>]*class="chip[^"]*"[^>]*aria-expanded="false"/g)).toHaveLength(4);
		expect(html).toContain(kit('kit.start'));
		expect(html).not.toContain(t('lobby.pickGame'));
	});

	it('keeps the rest closed under "More settings" until the host opens it', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toMatch(
			/aria-expanded="false"[^>]*>\s*<span class="title[^"]*">kit\.moreSettings</,
		);
		expect(html).not.toContain(t('lobby.gamer'));
		expect(html).not.toContain(t('option.discussion'));
	});

	it('says "Custom" once an option a pace sets differs from what the last pace left', () => {
		const changed = lobbyOf('p-sol', {
			selected: { id: IMPOSTOR, options: { ...HELD, discussionSec: 60 } },
		});
		const defaults = paceDefaultsOf(HELD);
		expect(chipsOf(draw(changed, keeping(defaults)))[0]).toBe(
			`${kit('kit.pace')} ${kit('kit.custom')}`,
		);
		// The words' region is outside the pace: changing it keeps the pace.
		const region = lobbyOf('p-sol', {
			selected: { id: IMPOSTOR, options: { ...HELD, region: '' } },
		});
		expect(draw(region, keeping(defaults))).not.toContain(kit('kit.custom'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const html = draw(lobbyOf('p-sol', { selected: null }));
		expect(html).toContain(t('lobby.pickGame'));
		expect(html).not.toContain(kit('kit.custom'));
		expect(html).toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
	});

	it('lets anyone seated in a public room, which has no host, set its chips and start it, but add no bot', () => {
		for (const you of ['p-sol', 'p-luna']) {
			const html = draw(lobbyOf(you, { mayStart: true, public: true, localeFixed: true }));
			expect(chipsOf(html)).toEqual(CHIPS);
			expect(html.match(/<button[^>]*class="chip[^"]*"[^>]*aria-expanded="false"/g)).toHaveLength(
				4,
			);
			expect(html).toContain(kit('kit.start'));
			expect(html).toContain(kit('kit.moreSettings'));
			expect(html).not.toContain(kit('kit.waitPlayer'));
			expect(html).not.toContain(kit('lobby.pickedBy', { name: 'Sol' }));
			expect(html).not.toContain(kit('lobby.addBot'));
			// The language stays the room's: its chip shows a lock, and a press says why.
			expect(html.match(/<button[^>]*class="chip[^"]*"[^>]*aria-disabled="true"/g)).toHaveLength(1);
			expect(html).toContain(ICONS.lock.d);
			expect(html).toContain(`hidden="">${kit('kit.gameLanguageFixed')}</p>`);
		}
		// In a room of their own, the host picks it as ever.
		const own = draw(lobbyOf('p-sol'));
		expect(own).not.toContain(ICONS.lock.d);
		expect(own).not.toContain(kit('kit.gameLanguageFixed'));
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
	});

	it('shows everyone else the same four chips, with nothing to press, and who starts it', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(chipsOf(html)).toEqual(CHIPS);
		expect(html.match(/<div class="chip still[^"]*"/g)).toHaveLength(4);
		expect(html).not.toMatch(/<button[^>]*class="chip/);
		expect(html).toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(html).not.toContain(kit('kit.start'));
		expect(html).not.toContain(kit('kit.moreSettings'));
	});

	it('says the game’s line, with its rules behind the "?"', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(html).toContain(t('description'));
		expect(html).toContain(`>${kit('kit.rules')}<`);
	});

	it('counts who’s in the room, with the host’s way to add a bot', () => {
		const hosting = draw(lobbyOf('p-sol'));
		expect(hosting).toContain(kit('lobby.count', { count: 3 }));
		expect(hosting).toContain(kit('lobby.addBot'));
		const waiting = draw(lobbyOf('p-luna'));
		expect(waiting).not.toContain(kit('lobby.addBot'));
	});

	it('says bots would watch, where the room says they don’t play it', () => {
		expect(draw(lobbyOf('p-luna', { bots: { more: true, watch: true } }))).toContain(
			kit('lobby.botsWatch'),
		);
	});
});

/** The rounds as the host's advanced options draw them, with the room holding `held`. */
const roundsOf = (held: number, language: typeof t): string =>
	render(Rounds, {
		props: { t: language, kit, rounds: held, onpick: () => {} },
	}).body.replace(/<!--.*?-->/g, '');

/** The count the stepper shows. */
const shown = (html: string): string | undefined =>
	/<span class="value[^"]*"[^>]*>([^<]*)<\/span>/.exec(html)?.[1];

describe('the Impostor’s rounds', () => {
	describe.each([
		['English', translatorOf(en)],
		['Spanish', translatorOf(es)],
	] as const)('in %s', (_, language) => {
		const line = language('option.autoRounds', {
			players: IMPOSTOR_AUTO_ROUNDS.fewPlayers,
			rounds: IMPOSTOR_AUTO_ROUNDS.fewRounds,
		});

		it('read the automatic rounds as 3, with what 3 players play under them, a step either way', () => {
			const html = roundsOf(IMPOSTOR_AUTO, language);
			expect(html).toContain(language('option.rounds'));
			expect(shown(html)).toBe('3');
			expect(html).toContain(line);
			expect(html).not.toMatch(/<button[^>]*disabled/);
		});

		it('read any other count as it is, with no line under it', () => {
			for (const held of [IMPOSTOR_AUTO_ROUNDS.rounds, 2, 10]) {
				const html = roundsOf(held, language);
				expect(shown(html), String(held)).toBe(String(held));
				expect(html, String(held)).not.toContain(line);
			}
		});
	});

	it('say the line in the production client’s words', () => {
		expect(
			t('option.autoRounds', {
				players: IMPOSTOR_AUTO_ROUNDS.fewPlayers,
				rounds: IMPOSTOR_AUTO_ROUNDS.fewRounds,
			}),
		).toBe('With 3 players, 2 are played');
	});

	it('have the same keys and parameters in both languages, none empty', () => {
		const params = (text: string): string[] =>
			[...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name ?? '').sort();
		for (const key of ['option.rounds', 'option.autoRounds'] as const) {
			expect(en[key].trim(), key).not.toBe('');
			expect(es[key].trim(), key).not.toBe('');
			expect(params(es[key]), key).toEqual(params(en[key]));
		}
		expect(params(es['option.autoRounds'])).toEqual(['players', 'rounds']);
	});
});
