// The game's lobby drawn to HTML from fake snapshots of the room's lobby: the host picks the time
// from a chip and starts it from the foot once three persons are here, bots never counting.
import {
	FORGETFUL,
	type LobbyContext,
	type LobbyMember,
	type LobbySnapshot,
} from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { kit, translatorOf } from '../fixtures';
import { en } from '../texts/en';
import Lobby from './Lobby.svelte';
import { DOODLE_CHAIN } from './options';

const t = translatorOf(en);

const member = (id: string, extra: Partial<LobbyMember> = {}): LobbyMember => ({
	id,
	name: id,
	avatar: null,
	host: false,
	away: false,
	watching: false,
	you: false,
	bot: false,
	level: null,
	...extra,
});

/** Sol's lobby, who hosts, with `members` besides her, the game picked at `timeScale`. */
const lobbyOf = (members: readonly LobbyMember[], timeScale = 1): LobbySnapshot => ({
	selected: { id: DOODLE_CHAIN, options: { timeScale } },
	contentLocale: 'es',
	contentLocales: ['es', 'en'],
	mayStart: true,
	members: [member('p-sol', { host: true, you: true }), ...members],
	bots: { more: true, watch: false },
});

const contextOf = (lobby: LobbySnapshot): LobbyContext<typeof en> => ({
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
});

const draw = (lobby: LobbySnapshot): string =>
	render(Lobby, { props: { context: contextOf(lobby) } }).body.replace(/<!--.*?-->/g, '');

/** The foot's "Start", as it's drawn. */
const startOf = (html: string): string =>
	/<button[^>]*>(?:(?!<\/button>).)*kit\.start(?:(?!<\/button>).)*<\/button>/s.exec(html)?.[0] ??
	'';

describe('the lobby', () => {
	it('shows the time the room holds', () => {
		expect(draw(lobbyOf([], 1.5))).toContain(t('option.time.1.5'));
	});

	it('holds the start until three persons are here, bots never counting', () => {
		const few = draw(lobbyOf([member('p-luna'), member('@bot:1', { bot: true })]));
		expect(few).toContain(t('lobby.persons', { count: 3 }));
		expect(startOf(few)).toContain('disabled');
		const enough = draw(lobbyOf([member('p-luna'), member('p-caro')]));
		expect(enough).not.toContain(t('lobby.persons', { count: 3 }));
		expect(startOf(enough)).not.toContain('disabled');
	});
});
