// Rate's lobby drawn to HTML from fake snapshots of the room's lobby, as the production client lays
// it out: the host picks the pace and the words' language, with the advanced options closed, and
// starts it from the foot; everyone else reads the pace and the words' language and waits for the
// host; everyone sees who's in the room. The advanced options, drawn alone, offer exactly the
// production client's values.
import {
	FORGETFUL,
	localeName,
	type LobbyContext,
	type LobbyMember,
	type LobbySnapshot,
} from '@partydita/game-kit';
import type { RateOptions } from '@partydita/protocol';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Advanced from './Advanced.svelte';
import Lobby from './Lobby.svelte';
import { RATE } from './options';

const t = translatorOf(en);

/** Rate's options as the room holds them at the normal pace, defaults filled in. */
const HELD: RateOptions = { rounds: 2, writeSec: 45, rateSec: 15, revealSec: 5, resultSec: 10 };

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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, Rate picked. */
function lobbyOf(
	you: string,
	{
		selected = { id: RATE, options: HELD },
		bots = { more: true, watch: false },
	}: Partial<LobbySnapshot> = {},
): LobbySnapshot {
	const members = [
		member('p-sol', 'Sol', { host: true }),
		member('p-luna', 'Luna'),
		member('@bot:1', 'Robotina', { bot: true }),
	].map((each) => ({ ...each, you: each.id === you }));
	return { selected, contentLocale: 'es', members, bots };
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

/** A component's HTML, without the markers Svelte leaves for hydration. */
const html = <Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
): string => render(component, { props }).body.replace(/<!--.*?-->/g, '');

const draw = (lobby: LobbySnapshot): string => html(Lobby, { context: contextOf(lobby) });

/** The advanced options over what the room holds, `changed` over the normal pace. */
const advanced = (changed: Partial<RateOptions>, language = t): string =>
	html(Advanced, { t: language, options: { ...HELD, ...changed }, onchange: () => {} });

/** The pace the host's picker shows pressed, by its name's key, or none. */
const pressedPace = (markup: string): string | undefined =>
	/aria-pressed="true"[^>]*>\s*<span class="name[^"]*">(kit\.\w+)</.exec(markup)?.[1];

/** Each of a row's choices, by its words, and which is pressed, in the group named `label`. */
function rowOf(markup: string, label: string): { choices: string[]; pressed: string[] } {
	const group = new RegExp(`aria-label="${label}"[^>]*>(.*?)</div>`, 's').exec(markup)?.[1] ?? '';
	const buttons = [...group.matchAll(/aria-pressed="(true|false)"[^>]*>\s*([^<]*?)\s*</g)];
	return {
		choices: buttons.map(([, , words]) => words ?? ''),
		pressed: buttons.filter(([, on]) => on === 'true').map(([, , words]) => words ?? ''),
	};
}

const holding = (options: RateOptions) => lobbyOf('p-sol', { selected: { id: RATE, options } });

describe('Rate’s lobby', () => {
	it('lets the host pick the pace, the one the room holds pressed, and start it from the foot', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(markup).toContain(kit('kit.pace'));
		expect(pressedPace(markup)).toBe('kit.normal');
		for (const minutes of [3, 5, 12]) expect(markup).toContain(kit('kit.minutes', { minutes }));
		expect(markup).not.toContain(kit('kit.custom'));
		expect(markup).toContain(kit('kit.start'));
		expect(markup).not.toContain(t('lobby.pickGame'));
	});

	it('presses the pace whose rounds and times the room holds, whatever its other times', () => {
		expect(pressedPace(draw(holding({ ...HELD, rounds: 1 })))).toBe('kit.quick');
		expect(pressedPace(draw(holding({ ...HELD, rounds: 5, revealSec: 3 })))).toBe('kit.long');
	});

	it('says "Custom", with no pace pressed, when the room’s rounds or times match none', () => {
		for (const options of [
			{ ...HELD, rounds: 3 },
			{ ...HELD, writeSec: 90 },
			{ ...HELD, rateSec: 8 },
		]) {
			const markup = draw(holding(options));
			expect(markup).toContain(kit('kit.custom'));
			expect(pressedPace(markup)).toBeUndefined();
		}
	});

	it('offers the words’ language outside the pace', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(markup).toContain(kit('kit.gameLanguage'));
		expect(markup).toMatch(
			new RegExp(`aria-pressed="true"[^>]*lang="es"[^>]*>${localeName('es')}<`),
		);
	});

	it('keeps the advanced options closed until the host opens them', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(markup).toContain(kit('kit.advanced'));
		expect(markup).toContain('aria-expanded="false"');
		expect(markup).not.toContain(t('option.rounds'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const markup = draw(lobbyOf('p-sol', { selected: null }));
		expect(markup).toContain(t('lobby.pickGame'));
		expect(markup).not.toContain(kit('kit.custom'));
		expect(pressedPace(markup)).toBeUndefined();
		expect(markup).toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
	});

	it('shows everyone else the pace and the words’ language, and who starts it, with no control', () => {
		const markup = draw(lobbyOf('p-luna'));
		expect(markup).toContain(
			kit('kit.paceIs', { pace: kit('kit.normal'), length: kit('kit.minutes', { minutes: 5 }) }),
		);
		expect(markup).toContain(kit('kit.gameInEs'));
		expect(markup).toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(markup).not.toContain(kit('kit.start'));
		expect(markup).not.toContain(`>${kit('kit.pace')}<`);
		expect(markup).not.toContain(kit('kit.advanced'));
		expect(markup).not.toContain('aria-pressed');
	});

	it('shows everyone else "Custom" when the room’s options match no pace', () => {
		const custom = lobbyOf('p-luna', { selected: { id: RATE, options: { ...HELD, rounds: 8 } } });
		expect(draw(custom)).toContain(kit('kit.custom'));
	});

	it('says the game’s line, with its rules behind the "?"', () => {
		const markup = draw(lobbyOf('p-luna'));
		expect(markup).toContain(t('description'));
		expect(markup).toContain(`aria-label="${kit('kit.rules')}"`);
	});

	it('lists who’s in the room, with the host’s way to change the bots', () => {
		const hosting = draw(lobbyOf('p-sol'));
		expect(hosting).toContain(kit('lobby.players', { count: 3 }));
		expect(hosting).toContain(kit('member.removeBot', { name: 'Robotina' }));
		expect(hosting).toContain(kit('lobby.addBot'));
		const waiting = draw(lobbyOf('p-luna'));
		expect(waiting).not.toContain(kit('member.removeBot', { name: 'Robotina' }));
		expect(waiting).not.toContain(kit('lobby.addBot'));
	});
});

describe('the advanced options', () => {
	it('offer exactly the production client’s rounds and times, each as the room holds it', () => {
		const markup = advanced({});
		expect(rowOf(markup, t('option.rounds'))).toEqual({
			choices: ['1', '2', '3', '5', '8'],
			pressed: ['2'],
		});
		expect(rowOf(markup, t('option.writeSec'))).toEqual({
			choices: ['30 s', '45 s', '60 s', '90 s'],
			pressed: ['45 s'],
		});
		expect(rowOf(markup, t('option.rateSec'))).toEqual({
			choices: ['8 s', '12 s', '15 s', '20 s'],
			pressed: ['15 s'],
		});
	});

	it('press none where the room holds a value they don’t offer', () => {
		expect(rowOf(advanced({ rounds: 4 }), t('option.rounds')).pressed).toEqual([]);
	});

	it('name every row in Spanish', () => {
		const markup = advanced({}, translatorOf(es));
		const rows = { rounds: 5, writeSec: 4, rateSec: 4 } as const;
		for (const [option, choices] of Object.entries(rows)) {
			const label = es[`option.${option as keyof typeof rows}`];
			expect(rowOf(markup, label).choices, label).toHaveLength(choices);
		}
	});
});
