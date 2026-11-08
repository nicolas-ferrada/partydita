// Who's in the room, as a game's lobby lists them, drawn to HTML: everyone in the room's order with
// what they are in words, and the host's way to add and take out bots, only where the room tells its
// bots.
import { translator } from '@partydita/core';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { LobbyBots, LobbyMember } from './lobby';
import LobbyPlayers from './LobbyPlayers.svelte';

const t = translator('en');

const member = (id: string, name: string, extra: Partial<LobbyMember> = {}): LobbyMember => ({
	id,
	name,
	// A preset's avatar, an icon with no letter in it, so that a row's text is only the list's.
	avatar: 'p:rocket',
	host: false,
	away: false,
	watching: false,
	you: false,
	bot: false,
	...extra,
});

/** A bot's button that takes it out, its scoped class beside its own. */
const DROP = /class="drop[\s"]/;
const DROPS = new RegExp(DROP.source, 'g');

const SOL = member('p-sol', 'Sol', { host: true });
const LUNA = member('p-luna', 'Luna', { away: true });
const BOT = member('@bot:1', 'Robotina', { bot: true });

interface Drawn {
	readonly html: string;
	/** Each row's text, its parts apart by single spaces. */
	readonly rows: readonly string[];
}

function draw(you: string, bots: LobbyBots | null = { more: true, watch: false }): Drawn {
	const members = [SOL, LUNA, BOT].map((each) => ({ ...each, you: each.id === you }));
	const html = render(LobbyPlayers, {
		props: { kit: t, members, bots, onAddBot() {}, onRemoveBot() {} },
	}).body.replace(/<!--.*?-->/g, '');
	const rows = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) =>
		(row ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim(),
	);
	return { html, rows };
}

describe('LobbyPlayers', () => {
	it('lists everyone in the room’s order, saying in words what each one is', () => {
		expect(draw(LUNA.id).rows).toEqual([
			`Sol ${t('member.host')}`,
			`${t('kit.you', { name: 'Luna' })} ${t('member.away')}`,
			`Robotina ${t('member.bot')}`,
		]);
	});

	it('lets the host take each bot out, and add one while one more fits', () => {
		const { html } = draw(SOL.id);
		expect(html).toContain(`aria-label="${t('member.removeBot', { name: 'Robotina' })}"`);
		expect(html.match(DROPS)).toHaveLength(1);
		expect(html).toContain(t('lobby.addBot'));
		expect(draw(SOL.id, { more: false, watch: false }).html).not.toContain(t('lobby.addBot'));
	});

	it('gives no one else a way to change the bots', () => {
		const { html } = draw(LUNA.id);
		expect(html).not.toMatch(DROP);
		expect(html).not.toContain(t('lobby.addBot'));
	});

	it('changes no bots while the room tells none, as during a game', () => {
		const { html } = draw(SOL.id, null);
		expect(html).not.toMatch(DROP);
		expect(html).not.toContain(t('lobby.addBot'));
	});

	it('says bots would watch a game they don’t play, when there are any', () => {
		expect(draw(LUNA.id, { more: true, watch: true }).html).toContain(t('lobby.botsWatch'));
		expect(draw(LUNA.id, { more: true, watch: false }).html).not.toContain(t('lobby.botsWatch'));
	});
});
