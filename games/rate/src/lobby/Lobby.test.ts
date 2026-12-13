// Rate's lobby drawn to HTML from fake snapshots of the room's lobby, laid out as the game's world:
// the host sets its four options that matter most from chips, with the time to guess closed under
// "More settings", and starts it from the foot; everyone else reads the same chips and waits for the
// host; everyone sees who's in the room. The options under "More settings", drawn alone, offer
// exactly the production client's values.
import {
	FORGETFUL,
	ICONS,
	localeName,
	type LobbyContext,
	type LobbyMember,
	type LobbySnapshot,
} from '@partydita/game-kit';
import { RATE_WRITE_SECONDS, type RateOptions } from '@partydita/protocol';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import { es } from '../texts/es';
import Advanced from './Advanced.svelte';
import Lobby from './Lobby.svelte';
import { RATE, ROUND_CHOICES } from './options';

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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, Rate picked, in Spanish. */
function lobbyOf(
	you: string,
	{
		selected = { id: RATE, options: HELD },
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

/** The options under "More settings" over what the room holds, `changed` over the normal pace. */
const advanced = (changed: Partial<RateOptions>, language = t): string =>
	html(Advanced, { t: language, options: { ...HELD, ...changed }, onchange: () => {} });

/** Each option's chip, as its words read: its name, then what the room holds. */
const chipsOf = (markup: string): string[] =>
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
	paceChip(kit('kit.normal'), 5),
	`${kit('kit.gameLanguage')} ${localeName('es')}`,
	`${t('option.rounds')} 2`,
	`${t('option.writeSec')} ${t('option.seconds', { seconds: 45 })}`,
];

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
	it('lets the host set its four options that matter most from chips, and start it from the foot', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(chipsOf(markup)).toEqual(CHIPS);
		expect(markup.match(/<button[^>]*class="chip[^"]*"[^>]*aria-expanded="false"/g)).toHaveLength(
			4,
		);
		expect(markup).toContain(kit('kit.start'));
		expect(markup).not.toContain(t('lobby.pickGame'));
	});

	it('offers on its chips exactly the production client’s rounds and times to write', () => {
		expect(ROUND_CHOICES).toEqual([1, 2, 3, 5, 8]);
		expect(RATE_WRITE_SECONDS).toEqual([30, 45, 60, 90]);
	});

	it('says the pace whose rounds and times the room holds, whatever its other times', () => {
		const quick = chipsOf(draw(holding({ ...HELD, rounds: 1 })));
		expect(quick[0]).toBe(paceChip(kit('kit.quick'), 3));
		expect(quick[2]).toBe(`${t('option.rounds')} 1`);
		expect(chipsOf(draw(holding({ ...HELD, rounds: 5, revealSec: 3 })))[0]).toBe(
			paceChip(kit('kit.long'), 12),
		);
	});

	it('says "Custom" for the pace when the room’s rounds or times match none', () => {
		for (const options of [
			{ ...HELD, rounds: 3 },
			{ ...HELD, writeSec: 90 },
			{ ...HELD, rateSec: 8 },
		]) {
			expect(chipsOf(draw(holding(options)))[0]).toBe(CUSTOM);
		}
	});

	it('says the words’ language in its own name, outside the pace', () => {
		const chips = chipsOf(draw(lobbyOf('p-sol', { contentLocale: 'en' })));
		expect(chips[0]).toBe(CHIPS[0]);
		expect(chips[1]).toBe(`${kit('kit.gameLanguage')} ${localeName('en')}`);
	});

	it('keeps the rest closed under "More settings" until the host opens it', () => {
		const markup = draw(lobbyOf('p-sol'));
		expect(markup).toMatch(
			/aria-expanded="false"[^>]*>\s*<span class="title[^"]*">kit\.moreSettings</,
		);
		expect(markup).not.toContain(t('option.rateSec'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const markup = draw(lobbyOf('p-sol', { selected: null }));
		expect(markup).toContain(t('lobby.pickGame'));
		expect(chipsOf(markup)).toEqual([kit('kit.pace'), CHIPS[1]]);
		expect(markup).not.toContain(kit('kit.moreSettings'));
		expect(markup).toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
	});

	it('lets anyone seated in a public room, which has no host, set its chips and start it, but add no bot', () => {
		for (const you of ['p-sol', 'p-luna']) {
			const markup = draw(lobbyOf(you, { mayStart: true, public: true, localeFixed: true }));
			expect(chipsOf(markup)).toEqual(CHIPS);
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
		expect(chipsOf(markup)).toEqual(CHIPS);
		expect(markup).not.toMatch(/<button[^>]*class="chip/);
		expect(markup).toContain(kit('kit.waitPlayer'));
		expect(markup).not.toContain(kit('kit.start'));
		expect(markup).not.toContain(kit('lobby.addBot'));
		expect(markup).not.toContain(ICONS.lock.d);
		expect(markup).not.toContain(kit('kit.gameLanguageFixed'));
	});

	it('shows everyone else the same four chips, with nothing to press, and who starts it', () => {
		const markup = draw(lobbyOf('p-luna'));
		expect(chipsOf(markup)).toEqual(CHIPS);
		expect(markup.match(/<div class="chip still[^"]*"/g)).toHaveLength(4);
		expect(markup).not.toMatch(/<button[^>]*class="chip/);
		expect(markup).toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(markup).not.toContain(kit('kit.start'));
		expect(markup).not.toContain(kit('kit.moreSettings'));
		expect(markup).not.toContain('aria-pressed');
	});

	it('shows everyone else "Custom" when the room’s options match no pace', () => {
		const custom = lobbyOf('p-luna', { selected: { id: RATE, options: { ...HELD, rounds: 8 } } });
		expect(chipsOf(draw(custom))[0]).toBe(CUSTOM);
	});

	it('says the game’s line, with its rules behind the "?"', () => {
		const markup = draw(lobbyOf('p-luna'));
		expect(markup).toContain(t('description'));
		expect(markup).toContain(`>${kit('kit.rules')}<`);
	});

	it('counts who’s in the room, with the host’s way to add a bot', () => {
		const hosting = draw(lobbyOf('p-sol'));
		expect(hosting).toContain(kit('lobby.count', { count: 3 }));
		expect(hosting).toContain(kit('lobby.addBot'));
		const waiting = draw(lobbyOf('p-luna'));
		expect(waiting).not.toContain(kit('lobby.addBot'));
	});
});

describe('the options under "More settings"', () => {
	it('offer exactly the production client’s times to guess, the room’s pressed, and nothing the chips set', () => {
		const markup = advanced({});
		expect(rowOf(markup, t('option.rateSec'))).toEqual({
			choices: ['8 s', '12 s', '15 s', '20 s'],
			pressed: ['15 s'],
		});
		expect(markup).not.toContain(t('option.rounds'));
		expect(markup).not.toContain(t('option.writeSec'));
	});

	it('press none where the room holds a time they don’t offer', () => {
		expect(rowOf(advanced({ rateSec: 10 }), t('option.rateSec')).pressed).toEqual([]);
	});

	it('name their row in Spanish', () => {
		const markup = advanced({}, translatorOf(es));
		expect(rowOf(markup, es['option.rateSec']).choices).toHaveLength(4);
	});
});
