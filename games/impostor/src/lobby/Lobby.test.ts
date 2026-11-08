// The Impostor's lobby drawn to HTML from fake snapshots of the room's lobby: the host picks how
// long it plays and starts it, everyone else sees what the room holds and waits for the host, and
// everyone sees who's in the room, as the room's lobby says.
import type { LobbyContext, LobbyMember, LobbySnapshot } from '@partydita/game-kit';
import type { ImpostorOptions } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { englishOf, kit } from '../fixtures';
import { en } from '../texts/en';
import Lobby from './Lobby.svelte';
import { IMPOSTOR } from './options';

const t = englishOf(en);

/** The Impostor's options as the room holds them, defaults filled in. */
const HELD: ImpostorOptions = {
	category: 'animals',
	region: 'AR',
	rounds: 0,
	laps: 0,
	turnSec: 0,
	discussionSec: 60,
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
	...extra,
});

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot, the Impostor picked. */
function lobbyOf(
	you: string,
	{
		selected = { id: IMPOSTOR, options: HELD },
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
	};
}

/** The lobby's HTML, without the markers Svelte leaves for hydration. */
const draw = (lobby: LobbySnapshot): string =>
	render(Lobby, { props: { context: contextOf(lobby) } }).body.replace(/<!--.*?-->/g, '');

/** The choices pressed, by their names, as the room holds them. */
const pressed = (html: string): string[] =>
	[...html.matchAll(/aria-pressed="true"[^>]*>\s*<span class="name[^"]*">([^<]*)</g)].map(
		([, name]) => name ?? '',
	);

/** What the room holds, as everyone but the host editing it reads it: each option over its value. */
const heldOf = (html: string): [string, string][] =>
	[...html.matchAll(/<dt[^>]*>([^<]*)<\/dt>\s*<dd[^>]*>([^<]*)<\/dd>/g)].map(([, label, value]) => [
		label ?? '',
		value ?? '',
	]);

describe('the Impostor’s lobby', () => {
	it('lets the host pick how long it plays, with the one the room holds pressed, and start', () => {
		const html = draw(lobbyOf('p-sol'));
		expect(html).toContain(t('lobby.length'));
		expect(pressed(html)).toEqual([t('lobby.normal')]);
		expect(html).toContain(t('lobby.presetRounds', { rounds: 2 }));
		expect(html).toContain(t('lobby.roundsAuto'));
		expect(html).toContain(t('lobby.start'));
	});

	it('asks the host to pick how long it plays first, with no start, until the room holds it', () => {
		const html = draw(lobbyOf('p-sol', { selected: { id: 'quiz', options: {} } }));
		expect(html).toContain(t('lobby.pickFirst'));
		expect(pressed(html)).toEqual([]);
		expect(html).not.toContain(t('lobby.start'));
	});

	it('shows everyone else the options the room holds, in the player’s words, and the host to wait for', () => {
		const html = draw(lobbyOf('p-luna'));
		expect(html).toContain(t('lobby.waitHost', { name: 'Sol' }));
		expect(html).not.toContain(t('lobby.length'));
		expect(html).not.toContain(t('lobby.start'));
		// The language of the words, in its own name.
		expect(html).toMatch(/<dd lang="es"[^>]*>Español<\/dd>/);
		expect(heldOf(html)).toEqual([
			[t('lobby.language'), 'Español'],
			[t('option.category'), t('category.animals')],
			[t('option.region'), t('region.ar')],
			[t('option.rounds'), t('option.auto')],
			[t('option.laps'), t('option.auto')],
			[t('option.turn'), t('option.auto')],
			[t('option.discussion'), t('option.seconds', { seconds: 60 })],
			[t('option.vote'), t('option.seconds', { seconds: 30 })],
			[t('option.timeScale'), t('option.scale', { scale: 1 })],
			[t('option.hideWord'), t('option.hideAuto')],
		]);
	});

	it('tells everyone else the host has yet to pick the game', () => {
		const html = draw(lobbyOf('p-luna', { selected: null }));
		expect(html).toContain(t('lobby.waitPick', { name: 'Sol' }));
		expect(heldOf(html)).toEqual([[t('lobby.language'), 'Español']]);
	});

	it('names a category a newer server offers as another one, and says whether the mix has gamer ones', () => {
		const held = (category: string) =>
			heldOf(
				draw(lobbyOf('p-luna', { selected: { id: IMPOSTOR, options: { ...HELD, category } } })),
			);
		expect(held('volcanoes')[1]).toEqual([t('option.category'), t('category.other')]);
		expect(held('mix').slice(1, 3)).toEqual([
			[t('option.category'), t('category.mix')],
			[t('option.gamer'), t('option.no')],
		]);
	});

	it('lists who’s in the room, with the host’s way to change the bots', () => {
		const hosting = draw(lobbyOf('p-sol'));
		expect(hosting).toContain(kit('lobby.players'));
		expect(hosting).toContain('Robotina');
		expect(hosting).toContain(kit('member.removeBot', { name: 'Robotina' }));
		expect(hosting).toContain(kit('lobby.addBot'));
		const waiting = draw(lobbyOf('p-luna'));
		expect(waiting).not.toContain(kit('member.removeBot', { name: 'Robotina' }));
		expect(waiting).not.toContain(kit('lobby.addBot'));
	});

	it('says bots would watch, where the room says they don’t play it', () => {
		expect(draw(lobbyOf('p-luna', { bots: { more: true, watch: true } }))).toContain(
			kit('lobby.botsWatch'),
		);
	});
});
