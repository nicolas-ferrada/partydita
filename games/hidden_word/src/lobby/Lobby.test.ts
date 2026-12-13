// Hidden Word's lobby drawn to HTML from fake snapshots of the room's lobby, laid out as the game's
// world: the host sets all four of its options from chips, with nothing more to open, and starts it
// from the foot; everyone else reads the same chips and waits for the host; everyone sees who's in
// the room.
import {
	FORGETFUL,
	ICONS,
	type LobbyContext,
	type LobbyMember,
	type LobbySnapshot,
} from '@partydita/game-kit';
import type { HiddenWordOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import Lobby from './Lobby.svelte';
import { HIDDEN_WORD } from './options';

const t = translatorOf(en);

/** Hidden Word's options as the room holds them at the normal pace, defaults filled in. */
const HELD: HiddenWordOptions = { words: 5, turnSec: 0, autoMaxSec: 15 };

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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, Hidden Word picked, in Spanish. */
function lobbyOf(
	you: string,
	{
		selected = { id: HIDDEN_WORD, options: HELD },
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

/** The lobby's HTML, without the markers Svelte leaves for hydration. */
const draw = (lobby: LobbySnapshot): string =>
	render(Lobby, { props: { context: contextOf(lobby) } }).body.replace(/<!--.*?-->/g, '');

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

/** The chips as the room holds the normal pace, in Spanish: five words, each turn as long as it takes. */
const CHIPS = [
	paceChip(kit('kit.normal'), 5),
	`${kit('kit.gameLanguage')} Español`,
	`${t('option.words')} 5`,
	`${t('option.turnSec')} ${t('option.auto')}`,
];

const holding = (options: HiddenWordOptions) =>
	lobbyOf('p-sol', { selected: { id: HIDDEN_WORD, options } });

describe('Hidden Word’s lobby', () => {
	it('lets the host set all four of its options from chips, and start it from the foot', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(chipsOf(html)).toEqual(CHIPS);
		expect(html.match(/<button[^>]*class="chip[^"]*"[^>]*aria-expanded="false"/g)).toHaveLength(4);
		expect(html).toContain(kit('kit.start'));
		expect(html).not.toContain(t('lobby.pickGame'));
	});

	it('says the pace every option of which the room holds', () => {
		const quick = chipsOf(draw(holding({ ...HELD, words: 3 })));
		expect(quick[0]).toBe(paceChip(kit('kit.quick'), 3));
		expect(quick[2]).toBe(`${t('option.words')} 3`);
		expect(chipsOf(draw(holding({ ...HELD, words: 8 })))[0]).toBe(paceChip(kit('kit.long'), 8));
	});

	it('says "Custom" for the pace when the room’s options match none', () => {
		for (const options of [
			{ ...HELD, words: 1 },
			{ ...HELD, turnSec: 20 },
		]) {
			expect(chipsOf(draw(holding(options)))[0]).toBe(CUSTOM);
		}
		expect(chipsOf(draw(holding({ ...HELD, turnSec: 20 })))[3]).toBe(
			`${t('option.turnSec')} ${t('option.seconds', { seconds: 20 })}`,
		);
	});

	it('says the words’ language in its own name, outside the pace', () => {
		const chips = chipsOf(draw(lobbyOf('p-sol', { contentLocale: 'en' })));
		expect(chips[0]).toBe(CHIPS[0]);
		expect(chips[1]).toBe(`${kit('kit.gameLanguage')} English`);
	});

	it('has nothing more to open than its chips', () => {
		expect(draw(lobbyOf('p-sol'))).not.toContain(kit('kit.moreSettings'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const html = draw(lobbyOf('p-sol', { selected: null }));
		expect(html).toContain(t('lobby.pickGame'));
		expect(chipsOf(html)).toEqual([kit('kit.pace'), CHIPS[1]]);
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

	it('shows everyone else "Custom" when the room’s options match no pace', () => {
		const custom = lobbyOf('p-luna', {
			selected: { id: HIDDEN_WORD, options: { ...HELD, turnSec: 10 } },
		});
		expect(chipsOf(draw(custom))[0]).toBe(CUSTOM);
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
});
