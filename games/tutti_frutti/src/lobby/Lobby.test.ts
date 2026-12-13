// Tutti Frutti's lobby drawn to HTML from fake snapshots of the room's lobby, laid out as the game's
// world: the host sets its four options that matter most from chips, with the gamer categories and
// the rest closed under "More settings", and starts it from the foot; everyone else reads the same
// chips and waits for the host. The options under "More settings" and the categories' picker, drawn
// as the host opens them.
import {
	FORGETFUL,
	ICONS,
	type LobbyContext,
	type LobbyMember,
	type LobbySnapshot,
} from '@partydita/game-kit';
import {
	TUTTI_FRUTTI_CATEGORY_NAME,
	TUTTI_FRUTTI_CLASSIC,
	TUTTI_FRUTTI_DECK,
	TUTTI_FRUTTI_PRESETS,
	TUTTI_FRUTTI_RANGES,
	type TuttiFruttiOptions,
} from '@partydita/protocol';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Advanced from './Advanced.svelte';
import Lobby from './Lobby.svelte';
import { TUTTI_FRUTTI } from './options';
import Picker from './Picker.svelte';

const t = translatorOf(en);

/** Tutti Frutti's options as the room holds them at the normal pace, its defaults. */
const HELD: TuttiFruttiOptions = { ...TUTTI_FRUTTI_PRESETS.normal, gamer: false };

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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, Tutti Frutti picked, in Spanish. */
function lobbyOf(
	you: string,
	{
		selected = { id: TUTTI_FRUTTI, options: HELD },
		contentLocale = 'es',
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
		bots: { more: true, watch: false },
		mayStart,
	};
}

/** The lobby's context, with the room fixed at `lobby`, sending nothing anywhere. */
function contextOf(lobby: LobbySnapshot): LobbyContext<typeof en> {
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
		memory: FORGETFUL,
		claimBack: () => () => {},
	};
}

/** The HTML of a component, without the markers Svelte leaves for hydration. */
function html<Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
): string {
	return render(component, { props }).body.replace(/<!--.*?-->/g, '');
}

const draw = (lobby: LobbySnapshot): string => html(Lobby, { context: contextOf(lobby) });

const advanced = (options: Partial<TuttiFruttiOptions>, language = t): string =>
	html(Advanced, { t: language, kit, options: { ...HELD, ...options }, onedit: () => {} });

const picker = (options: Partial<TuttiFruttiOptions>, language = t): string =>
	html(Picker, {
		t: language,
		options: { ...HELD, categoryMode: 'chosen', ...options },
		onedit: () => {},
	});

/** The deck's chips, in order: each one's name, and whether it's pressed and can be pressed. */
function chipsOf(markup: string): { name: string; on: boolean; off: boolean }[] {
	return [
		...markup.matchAll(/<button type="button" class="chip([^"]*)"([^>]*)>([\s\S]*?)<\/button>/g),
	].map(([, , attributes = '', inside = '']) => ({
		name: /<span class="name[^"]*">([^<]*)</.exec(inside)?.[1] ?? '',
		on: attributes.includes('aria-pressed="true"'),
		off: attributes.includes('disabled'),
	}));
}

const escaped = (text: string): string => text.replace(/&/g, '&amp;');

/** Each option's chip in the lobby, as its words read: its name, then what the room holds. */
const optionChipsOf = (markup: string): string[] =>
	[...markup.matchAll(/<(button|div)[^>]*class="chip\b[^"]*"[^>]*>(.*?)<\/\1>/gs)].map(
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

/** The chips as the room holds the normal pace, in Spanish. */
const CHIPS = [
	paceChip(kit('kit.normal'), 6),
	`${kit('kit.gameLanguage')} Español`,
	`${t('option.rounds')} 3`,
	`${t('option.letters')} ${t('option.lettersClassic')}`,
];

const holding = (options: Partial<TuttiFruttiOptions>, you = 'p-sol') =>
	lobbyOf(you, { selected: { id: TUTTI_FRUTTI, options: { ...HELD, ...options } } });

describe('Tutti Frutti’s lobby', () => {
	it('lets the host set its four options that matter most from chips, and start it from the foot', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(optionChipsOf(markup)).toEqual(CHIPS);
		expect(markup.match(/<button[^>]*class="chip[^"]*"[^>]*aria-expanded="false"/g)).toHaveLength(
			4,
		);
		expect(markup).toContain(kit('kit.start'));
		expect(markup).not.toContain(t('lobby.pickGame'));
	});

	it('says the pace every option of which the room holds', () => {
		const quick = optionChipsOf(draw(holding(TUTTI_FRUTTI_PRESETS.quick)));
		expect(quick[0]).toBe(paceChip(kit('kit.quick'), 4));
		expect(quick[2]).toBe(`${t('option.rounds')} 2`);
		expect(optionChipsOf(draw(holding(TUTTI_FRUTTI_PRESETS.long)))[0]).toBe(
			paceChip(kit('kit.long'), 13),
		);
	});

	it('says "Custom" for the pace once the room’s options match no pace', () => {
		const custom = optionChipsOf(draw(holding({ letters: 'easy' })));
		expect(custom[0]).toBe(CUSTOM);
		expect(custom[3]).toBe(`${t('option.letters')} ${t('option.lettersEasy')}`);
		// The gamer categories are outside the pace: turning them on keeps it.
		expect(optionChipsOf(draw(holding({ gamer: true })))[0]).toBe(CHIPS[0]);
	});

	it('says "Custom" for the letters where the room holds the host’s own, which the production client never offers', () => {
		const own = optionChipsOf(draw(holding({ letters: 'custom', customLetters: 'ABCDEF' })));
		expect(own[3]).toBe(`${t('option.letters')} ${kit('kit.custom')}`);
	});

	it('says the words’ language in its own name, outside the pace', () => {
		const chips = optionChipsOf(draw(lobbyOf('p-sol', { contentLocale: 'en' })));
		expect(chips[0]).toBe(CHIPS[0]);
		expect(chips[1]).toBe(`${kit('kit.gameLanguage')} English`);
	});

	it('keeps the gamer categories and the rest closed under "More settings" until the host opens it', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(markup).toMatch(
			/aria-expanded="false"[^>]*>\s*<span class="title[^"]*">kit\.moreSettings</,
		);
		expect(markup).not.toContain(t('lobby.gamer'));
		expect(markup).not.toContain(t('option.categories'));
		expect(markup).not.toContain(t('option.writeTime'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const markup = draw(lobbyOf('p-sol', { selected: null }));
		expect(markup).toContain(t('lobby.pickGame'));
		expect(optionChipsOf(markup)).toEqual([kit('kit.pace'), CHIPS[1]]);
		expect(markup).not.toContain(kit('kit.moreSettings'));
		expect(markup).toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
	});

	it('lets anyone seated in a public room, which has no host, set its chips and start it, but add no bot', () => {
		for (const you of ['p-sol', 'p-luna']) {
			const markup = draw(lobbyOf(you, { mayStart: true, public: true, localeFixed: true }));
			expect(optionChipsOf(markup)).toEqual(CHIPS);
			expect(markup.match(/<button[^>]*class="chip[^"]*"[^>]*aria-expanded="false"/g)).toHaveLength(
				4,
			);
			expect(markup).toContain(kit('kit.start'));
			expect(markup).toContain(kit('kit.moreSettings'));
			expect(markup).not.toContain(kit('kit.waitPlayer'));
			expect(markup).not.toContain(kit('lobby.pickedBy', { name: 'Sol' }));
			expect(markup).not.toContain(kit('lobby.addBot'));
			// The language stays the room's: its chip shows a lock, and a press says why.
			expect(markup.match(/<button[^>]*class="chip[^"]*"[^>]*aria-disabled="true"/g)).toHaveLength(
				1,
			);
			expect(markup).toContain(ICONS.lock.d);
			expect(markup).toContain(`hidden="">${kit('kit.gameLanguageFixed')}</p>`);
		}
		// In a room of their own, the host picks it as ever.
		const own = draw(lobbyOf('p-sol'));
		expect(own).not.toContain(ICONS.lock.d);
		expect(own).not.toContain(kit('kit.gameLanguageFixed'));
	});
	it('gives the audience of a public room the chips to read, and nothing to press', () => {
		const markup = draw(lobbyOf('p-sky', { mayStart: false, public: true, localeFixed: true }));
		expect(optionChipsOf(markup)).toEqual(CHIPS);
		expect(markup).not.toMatch(/<button[^>]*class="chip/);
		expect(markup).toContain(kit('kit.waitPlayer'));
		expect(markup).not.toContain(kit('kit.start'));
		expect(markup).not.toContain(kit('lobby.addBot'));
		expect(markup).not.toContain(ICONS.lock.d);
		expect(markup).not.toContain(kit('kit.gameLanguageFixed'));
	});

	it('shows everyone else the same four chips, with nothing to press, and who starts it', () => {
		const markup = draw(lobbyOf('p-luna'));
		expect(optionChipsOf(markup)).toEqual(CHIPS);
		expect(markup.match(/<div class="chip still[^"]*"/g)).toHaveLength(4);
		expect(markup).not.toMatch(/<button[^>]*class="chip/);
		expect(markup).toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(markup).not.toContain(kit('kit.start'));
		expect(markup).not.toContain(t('lobby.gamer'));
		expect(markup).not.toContain(kit('kit.moreSettings'));
		const custom = optionChipsOf(draw(holding({ rounds: 9 }, 'p-luna')));
		expect(custom[0]).toBe(CUSTOM);
		expect(custom[2]).toBe(`${t('option.rounds')} 9`);
	});

	it('says the game’s line, with its rules behind the "?", and who’s in the room', () => {
		const markup = draw(lobbyOf('p-luna'));
		expect(markup).toContain(t('description'));
		expect(markup).toContain(`>${kit('kit.rules')}<`);
		expect(markup).toContain(kit('lobby.count', { count: 3 }));
	});
});

describe('the options under "More settings"', () => {
	it('hold exactly the production client’s rows past the chips, each as the room holds it', () => {
		const markup = advanced({});
		for (const key of [
			'option.categories',
			'option.players',
			'option.classic',
			'option.random',
			'option.chosen',
			'option.count',
			'option.writeTime',
			'option.basta',
			'option.bastaFull',
			'option.bastaAllButOne',
			'option.bastaOff',
			'option.responsibleBasta',
			'option.responsibleBastaHint',
			'option.bonus',
			'option.bonusHint',
			'option.timers',
			'option.timersNormal',
		] as const) {
			expect(markup, key).toContain(escaped(t(key)));
		}
		for (const seconds of [60, 90, 120, 180]) {
			expect(markup).toContain(t('option.seconds', { seconds }));
		}
		expect(markup).toMatch(/aria-pressed="true"[^>]*>\s*Players’ own/);
		expect(markup).toMatch(/aria-pressed="true"[^>]*>\s*60 s/);
		expect(markup).toMatch(/aria-pressed="true"[^>]*>\s*All filled/);
		expect(markup).toMatch(
			new RegExp(`${t('option.changeEachRound')}</span>[^]*?role="switch"\\s+aria-checked="true"`),
		);
		expect(markup).not.toContain(t('option.customHint'));
	});

	it('hold neither the rounds nor the letters, which are the lobby’s chips', () => {
		const markup = advanced({});
		expect(markup).not.toContain(t('option.rounds'));
		expect(markup).not.toContain(t('option.letters'));
		expect(markup).not.toContain(t('option.lettersEasy'));
	});

	it('offers other ones every round only for the players’ and random categories, and no count for picked ones', () => {
		expect(advanced({ categoryMode: 'players' })).toContain(t('option.changeEachRound'));
		expect(advanced({ categoryMode: 'random' })).toContain(t('option.changeEachRound'));
		expect(advanced({ categoryMode: 'classic' })).not.toContain(t('option.changeEachRound'));
		const off = advanced({ changeEachRound: false });
		expect(off).toMatch(
			new RegExp(`${t('option.changeEachRound')}</span>[^]*?role="switch"\\s+aria-checked="false"`),
		);
		const picking = advanced({ categoryMode: 'chosen', chosen: TUTTI_FRUTTI_CLASSIC });
		expect(picking).not.toContain(t('option.changeEachRound'));
		expect(picking).not.toContain(escaped(t('option.count')));
		expect(picking).toContain(t('option.customHint'));
	});

	it('names every row in Spanish', () => {
		const markup = advanced({}, translatorOf(es));
		expect(markup).toContain('De los jugadores');
		expect(markup).toContain('Quién puede cantar ¡Basta!');
		expect(markup).toContain('×1,5');
	});
});

describe('the categories’ picker', () => {
	it('offers every category of the deck, in the deck’s order, named in the player’s language', () => {
		const chips = chipsOf(picker({ chosen: TUTTI_FRUTTI_CLASSIC }));
		expect(chips).toHaveLength(TUTTI_FRUTTI_DECK.length);
		expect(chips.map(({ name }) => name)).toEqual(
			TUTTI_FRUTTI_DECK.map((id) => escaped(en[`deck.${id}`])),
		);
		const spanish = chipsOf(picker({ chosen: TUTTI_FRUTTI_CLASSIC }, translatorOf(es)));
		expect(spanish[0]?.name).toBe('Nombre');
	});

	it('presses those the room holds, and keeps the count within its range', () => {
		const { min, max } = TUTTI_FRUTTI_RANGES.picked;
		const fewest = chipsOf(picker({ chosen: TUTTI_FRUTTI_DECK.slice(0, min) }));
		expect(fewest.filter(({ on }) => on)).toHaveLength(min);
		// The fewest picked can't be dropped; any other can be picked.
		expect(fewest.every(({ on, off }) => on === off)).toBe(true);
		const most = chipsOf(picker({ chosen: TUTTI_FRUTTI_DECK.slice(0, max) }));
		// The most picked: none more can be picked, and any picked can be dropped.
		expect(most.every(({ on, off }) => on !== off)).toBe(true);
	});

	it('shows the host’s own picked, with an ✕ of its own only while one can go, and how many are picked', () => {
		const { min, max } = TUTTI_FRUTTI_RANGES.picked;
		const remove = new RegExp(
			`<button[^>]*class="remove[^"]*"[^>]*aria-label="${t('option.remove', { name: 'Pizza toppings' })}"[^>]*>`,
		);
		const some = picker({ chosen: ['animal', 'color', 'city'], custom: ['Pizza toppings'] });
		expect(some).toMatch(
			/<span class="chip on own off[^"]*">[\s\S]*?Pizza toppings<\/span>\s*<\/span>/,
		);
		expect(some).not.toMatch(remove);
		expect(some).toContain(t('option.picked', { count: min, min, max }));
		const more = picker({ chosen: TUTTI_FRUTTI_CLASSIC, custom: ['Pizza toppings'] });
		expect(more).toMatch(
			/<span class="chip on own svelte[^"]*">[\s\S]*?Pizza toppings<\/span>\s*<button/,
		);
		expect(remove.exec(more)?.[0]).not.toContain('disabled');
		expect(more).toContain(t('option.picked', { count: 9, min, max }));
	});

	it('offers a field for the host’s own, as long as the game takes, with "Add"', () => {
		const markup = picker({ chosen: TUTTI_FRUTTI_CLASSIC });
		expect(markup).toContain(`placeholder="${t('option.customHint')}"`);
		expect(markup).toContain(`maxlength="${TUTTI_FRUTTI_CATEGORY_NAME.max}"`);
		expect(markup).toMatch(new RegExp(`<button[^>]*>\\s*${t('option.add')}\\s*<`));
	});
});
