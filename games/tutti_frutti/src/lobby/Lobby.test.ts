// Tutti Frutti's lobby drawn to HTML from fake snapshots of the room's lobby, as the production
// client lays it out: the host picks the pace, the gamer categories and the words' language, with
// the advanced options closed, and starts it from the foot; everyone else reads the pace and the
// words' language and waits for the host. The advanced options and the categories' picker, drawn
// as the host opens them.
import {
	FORGETFUL,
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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, Tutti Frutti picked. */
function lobbyOf(
	you: string,
	{ selected = { id: TUTTI_FRUTTI, options: HELD } }: Partial<LobbySnapshot> = {},
): LobbySnapshot {
	const members = [
		member('p-sol', 'Sol', { host: true }),
		member('p-luna', 'Luna'),
		member('@bot:1', 'Robotina', { bot: true }),
	].map((each) => ({ ...each, you: each.id === you }));
	return { selected, contentLocale: 'es', members, bots: { more: true, watch: false } };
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

describe('Tutti Frutti’s lobby', () => {
	it('lets the host pick the pace, the one the room holds pressed, and start it from the foot', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(markup).toContain(kit('kit.pace'));
		expect(markup).toMatch(/aria-pressed="true"[^>]*>\s*<span class="name[^"]*">kit\.normal</);
		for (const minutes of [4, 6, 13]) expect(markup).toContain(kit('kit.minutes', { minutes }));
		expect(markup).not.toContain(kit('kit.custom'));
		expect(markup).toContain(kit('kit.start'));
		expect(markup).not.toContain(t('lobby.pickGame'));
	});

	it('says "Custom", with no pace pressed, once the room’s options match no pace', () => {
		const custom = { id: TUTTI_FRUTTI, options: { ...HELD, letters: 'easy' } };
		const markup = draw(lobbyOf('p-sol', { selected: custom }));
		expect(markup).toContain(kit('kit.custom'));
		expect(markup).not.toMatch(/aria-pressed="true"[^>]*>\s*<span class="name/);
		// The gamer categories are outside the pace: turning them on keeps it.
		const gamer = { id: TUTTI_FRUTTI, options: { ...HELD, gamer: true } };
		expect(draw(lobbyOf('p-sol', { selected: gamer }))).not.toContain(kit('kit.custom'));
	});

	it('offers the gamer categories and the words’ language outside the pace', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(markup).toContain(t('lobby.gamer'));
		expect(markup).toContain(t('lobby.gamerHint'));
		expect(markup).toContain('role="switch" aria-checked="false"');
		expect(markup).toContain(kit('kit.gameLanguage'));
		expect(markup).toContain('Español');
	});

	it('keeps the advanced options closed until the host opens them', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(markup).toContain(kit('kit.advanced'));
		expect(markup).toContain('aria-expanded="false"');
		expect(markup).not.toContain(t('option.categories'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const markup = draw(lobbyOf('p-sol', { selected: null }));
		expect(markup).toContain(t('lobby.pickGame'));
		expect(markup).not.toContain(kit('kit.custom'));
		expect(markup).toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
	});

	it('shows everyone else the pace and the words’ language, and who starts it', () => {
		const markup = draw(lobbyOf('p-luna'));
		expect(markup).toContain(
			kit('kit.paceIs', { pace: kit('kit.normal'), length: kit('kit.minutes', { minutes: 6 }) }),
		);
		expect(markup).toContain(kit('kit.gameInEs'));
		expect(markup).toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(markup).not.toContain(kit('kit.start'));
		expect(markup).not.toContain(t('lobby.gamer'));
		expect(markup).not.toContain(kit('kit.advanced'));
		const custom = { id: TUTTI_FRUTTI, options: { ...HELD, rounds: 9 } };
		expect(draw(lobbyOf('p-luna', { selected: custom }))).toContain(kit('kit.custom'));
	});

	it('says the game’s line, with its rules behind the "?", and who’s in the room', () => {
		const markup = draw(lobbyOf('p-luna'));
		expect(markup).toContain(t('description'));
		expect(markup).toContain(`aria-label="${kit('kit.rules')}"`);
		expect(markup).toContain(kit('lobby.players', { count: 3 }));
	});
});

describe('the advanced options', () => {
	it('hold exactly the production client’s rows, each as the room holds it', () => {
		const markup = advanced({});
		for (const key of [
			'option.categories',
			'option.players',
			'option.classic',
			'option.random',
			'option.chosen',
			'option.count',
			'option.rounds',
			'option.letters',
			'option.lettersClassic',
			'option.lettersEasy',
			'option.lettersAll',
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
		expect(markup).not.toContain(t('option.changeEachRound'));
		expect(markup).not.toContain(t('option.customHint'));
	});

	it('offers other ones every round only for random categories, and no count for picked ones', () => {
		expect(advanced({ categoryMode: 'random' })).toContain(t('option.changeEachRound'));
		const picking = advanced({ categoryMode: 'chosen', chosen: TUTTI_FRUTTI_CLASSIC });
		expect(picking).not.toContain(escaped(t('option.count')));
		expect(picking).toContain(t('option.customHint'));
	});

	it('presses no letters where the room holds the host’s own, which the production client never offers', () => {
		const markup = advanced({ letters: 'custom', customLetters: 'ABCDEF' });
		expect(markup).not.toMatch(/aria-pressed="true"[^>]*>\s*(Classic|Easy|All)\s*</);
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
