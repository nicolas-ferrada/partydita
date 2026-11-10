// Hidden Word's lobby drawn to HTML from fake snapshots of the room's lobby, as the production
// client lays it out: the host picks the pace and the words' language, with the advanced options
// closed, and starts it from the foot; everyone else reads the pace and the words' language and
// waits for the host; everyone sees who's in the room.
import {
	FORGETFUL,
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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, Hidden Word picked. */
function lobbyOf(
	you: string,
	{
		selected = { id: HIDDEN_WORD, options: HELD },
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

/** The lobby's HTML, without the markers Svelte leaves for hydration. */
const draw = (lobby: LobbySnapshot): string =>
	render(Lobby, { props: { context: contextOf(lobby) } }).body.replace(/<!--.*?-->/g, '');

/** The pace the host's picker shows pressed, by its name's key, or none. */
const pressedPace = (html: string): string | undefined =>
	/aria-pressed="true"[^>]*>\s*<span class="name[^"]*">(kit\.\w+)</.exec(html)?.[1];

const holding = (options: HiddenWordOptions) =>
	lobbyOf('p-sol', { selected: { id: HIDDEN_WORD, options } });

describe('Hidden Word’s lobby', () => {
	it('lets the host pick the pace, the one the room holds pressed, and start it from the foot', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toContain(kit('kit.pace'));
		expect(pressedPace(html)).toBe('kit.normal');
		for (const minutes of [3, 5, 8]) expect(html).toContain(kit('kit.minutes', { minutes }));
		expect(html).not.toContain(kit('kit.custom'));
		expect(html).toContain(kit('kit.start'));
		expect(html).not.toContain(t('lobby.pickGame'));
	});

	it('presses the pace every option of which the room holds', () => {
		expect(pressedPace(draw(holding({ ...HELD, words: 3 })))).toBe('kit.quick');
		expect(pressedPace(draw(holding({ ...HELD, words: 8 })))).toBe('kit.long');
	});

	it('says "Custom", with no pace pressed, when the room’s options match none', () => {
		for (const options of [
			{ ...HELD, words: 1 },
			{ ...HELD, turnSec: 20 },
		]) {
			const html = draw(holding(options));
			expect(html).toContain(kit('kit.custom'));
			expect(pressedPace(html)).toBeUndefined();
		}
	});

	it('offers the words’ language outside the pace', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toContain(kit('kit.gameLanguage'));
		expect(html).toMatch(/aria-pressed="true"[^>]*lang="es"[^>]*>Español</);
	});

	it('keeps the advanced options closed until the host opens them', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toContain(kit('kit.advanced'));
		expect(html).toContain('aria-expanded="false"');
		expect(html).not.toContain(t('option.words'));
		expect(html).not.toContain(t('option.turnSec'));
	});

	it('asks the host to pick the game first, with "Start" off, until the room holds it', () => {
		const html = draw(lobbyOf('p-sol', { selected: null }));
		expect(html).toContain(t('lobby.pickGame'));
		expect(html).not.toContain(kit('kit.custom'));
		expect(pressedPace(html)).toBeUndefined();
		expect(html).toMatch(/<button[^>]*disabled[^>]*>\s*kit\.start/);
	});

	it('shows everyone else the pace and the words’ language, and who starts it', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(html).toContain(
			kit('kit.paceIs', { pace: kit('kit.normal'), length: kit('kit.minutes', { minutes: 5 }) }),
		);
		expect(html).toContain(kit('kit.gameInEs'));
		expect(html).toContain(kit('kit.waitHost', { name: 'Sol' }));
		expect(html).not.toContain(kit('kit.start'));
		expect(html).not.toContain(`>${kit('kit.pace')}<`);
		expect(html).not.toContain(kit('kit.advanced'));
	});

	it('shows everyone else "Custom" when the room’s options match no pace', () => {
		const custom = lobbyOf('p-luna', {
			selected: { id: HIDDEN_WORD, options: { ...HELD, turnSec: 10 } },
		});
		expect(draw(custom)).toContain(kit('kit.custom'));
	});

	it('says the game’s line, with its rules behind the "?"', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(html).toContain(t('description'));
		expect(html).toContain(`aria-label="${kit('kit.rules')}"`);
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
