// A game's lobby laid out, drawn to HTML: one tree for a phone and a computer, which the page's
// layout lays out. It holds who's in the room twice, the players' card and the table's row, with the
// host's ways to add and take out bots in each; the game's picture where the app draws one; the
// game's line with "How to play", its words there for a computer; what the game puts on its card;
// what an ask says; and the start, or who starts it. Which of it a layout shows takes a browser's:
// the tests check it's all there to lay out.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { LobbyContext, LobbyMember, LobbySnapshot } from './lobby';
import LobbyLayout from './LobbyLayout.svelte';

const kit = translator('en');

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

/** The room's lobby on `you`'s screen: Sol hosts, with Luna and a bot. */
const lobbyOf = (you: string, bots: LobbySnapshot['bots'] = { more: true, watch: false }) => ({
	selected: { id: 'fake', options: {} },
	contentLocale: 'en' as const,
	members: [
		member('p-sol', 'Sol', { host: true, level: 7 }),
		member('p-luna', 'Luna', { level: 3 }),
		member('@bot:1', 'Robotina', { bot: true }),
	].map((each) => ({ ...each, you: each.id === you })),
	bots,
});

const context = (extra: Partial<LobbyContext> = {}) => ({
	kit,
	claimBack: () => () => {},
	...extra,
});

const draw = (props: Record<string, unknown>): string =>
	render(LobbyLayout as Component<Record<string, unknown>>, {
		props: {
			context: context(),
			lobby: lobbyOf('p-sol'),
			busy: false,
			description: 'A game in a line.',
			rules: ['First.', 'Second.'],
			onRetry() {},
			onAddBot() {},
			onRemoveBot() {},
			startDisabled: false,
			onstart() {},
			settings: createRawSnippet(() => ({ render: () => '<div class="mine">The options</div>' })),
			...props,
		},
	})
		.body.replace(/<!--.*?-->/gs, '')
		// Only what's drawn: the spaces between tags are Svelte's.
		.replace(/>\s+</g, '><');

const count = (html: string, text: string): number => html.split(text).length - 1;

describe('LobbyLayout', () => {
	it('holds who’s in the room as the players’ card and as the table’s row', () => {
		const html = draw({});
		expect(html).toMatch(/<div class="row[^"]*"><div class="table/);
		expect(html).toMatch(/<div class="players[^"]*">/);
		// The card's title, and the row's count at its far end.
		expect(count(html, kit('lobby.players', { count: 3 }))).toBe(2);
		expect(html).toMatch(/<span class="said[^"]*">Sol \(you\), Level 7, Host<\/span>/);
		expect(html).toMatch(
			new RegExp(`<span class="said[^"]*">Robotina, ${kit('member.bot')}</span>`),
		);
	});

	it('gives the host a way to take each bot out and to add one, in both', () => {
		const html = draw({});
		expect(count(html, `aria-label="${kit('member.removeBot', { name: 'Robotina' })}"`)).toBe(2);
		expect(count(html, kit('lobby.addBot'))).toBe(2);
		// In the row, after the bot's chip alone, and at its end.
		expect(html.match(/<span class="act[^"]*"><button/g)).toHaveLength(1);
		expect(html).toMatch(/<div class="end[^"]*"><button[^>]*>[\s\S]*?Add a bot/);
	});

	it('gives everyone else neither', () => {
		const html = draw({ lobby: lobbyOf('p-luna') });
		expect(html).not.toContain(kit('member.removeBot', { name: 'Robotina' }));
		expect(html).not.toContain(kit('lobby.addBot'));
		expect(html).not.toMatch(/class="(act|end)/);
		expect(html).toContain(kit('kit.waitHost', { name: 'Sol' }));
	});

	it('adds no bot where no more fit, and says bots watch where they do', () => {
		const html = draw({ lobby: lobbyOf('p-sol', { more: false, watch: true }) });
		expect(html).not.toContain(kit('lobby.addBot'));
		// The players' card's line, and the row's under it.
		expect(count(html, kit('lobby.botsWatch'))).toBe(2);
	});

	it('draws the game’s picture where the app gives one, and none otherwise', () => {
		expect(draw({})).not.toMatch(/class="picture/);
		const picture = () => () => {};
		expect(draw({ context: context({ picture }) })).toMatch(
			/<div class="hero[^"]*"><div class="picture[^"]*"><\/div><div class="tile/,
		);
	});

	it('says the game’s line, with "How to play", its words for a computer, over what the game puts on its card', () => {
		const html = draw({});
		expect(html).toMatch(
			/<div class="tile[^"]*"><p class="description[^"]*">A game in a line\.<\/p><button[^>]*class="icon-button words[^"]*"[^>]*aria-label="How to play"[^>]*aria-haspopup="dialog"/,
		);
		expect(html).toMatch(/<span class="label[^"]*" aria-hidden="true">How to play<\/span>/);
		expect(html).toMatch(/<div class="options[^"]*"><div class="mine">The options<\/div><\/div>/);
		expect(draw({ flush: true })).toMatch(/<div class="tile flush/);
	});

	it('says what an ask came to, and starts at the foot', () => {
		const html = draw({ note: { kind: 'unanswered' } });
		expect(html).toMatch(/<div class="asked[^"]*"><div class="note[^"]*" role="alert">/);
		expect(html).toMatch(/<div class="bar[^"]*">[\s\S]*Start/);
		expect(draw({})).not.toMatch(/class="asked/);
	});

	it('hints at Enter and A on Start only where the app gives it the keys', () => {
		expect(draw({})).not.toMatch(/<kbd/);
		const html = draw({ context: context({ claimStart: () => () => {} }) });
		expect(html).toMatch(
			/Start\s*<span class="keys[^"]*" aria-hidden="true"><kbd class="enter[^"]*">Enter<\/kbd><kbd class="pad[^"]*">A<\/kbd><\/span>/,
		);
		expect(
			draw({ context: context({ claimStart: () => () => {} }), lobby: lobbyOf('p-luna') }),
		).not.toMatch(/<kbd/);
	});
});
