// Who's in the room, as a game's lobby lists them, drawn to HTML: everyone in the room's order with
// their level and what they are in words, the host's way to add and take out bots, only where the
// room tells its bots, and a warning that a game alone with bots is practice.
import { LOCALES, translator, type Locale } from '@partydita/core';
import { ICONS } from '@partydita/ui';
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
	level: null,
	...extra,
});

/** A bot's button that takes it out, its scoped class beside its own. */
const DROP = /class="drop[\s"]/;
const DROPS = new RegExp(DROP.source, 'g');
/** Where a row shows a level of 7, or -1. */
const levelIn = (row: string): number => row.indexOf(t('member.level', { level: 7 }));

const SOL = member('p-sol', 'Sol', { host: true, level: 7 });
const LUNA = member('p-luna', 'Luna', { away: true });
const BOT = member('@bot:1', 'Robotina', { bot: true });
const PLAY: LobbyBots = { more: true, watch: false };

interface Drawn {
	readonly html: string;
	/** Each row's text, its parts apart by single spaces. */
	readonly rows: readonly string[];
	/** Each row's HTML. */
	readonly rowsHtml: readonly string[];
}

function drawMembers(
	members: readonly LobbyMember[],
	bots: LobbyBots | null = PLAY,
	locale: Locale = 'en',
): Drawn {
	const html = render(LobbyPlayers, {
		props: { kit: translator(locale), members, bots, onAddBot() {}, onRemoveBot() {} },
	}).body.replace(/<!--.*?-->/g, '');
	const rowsHtml = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) => row ?? '');
	const rows = rowsHtml.map((row) =>
		row
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim(),
	);
	return { html, rows, rowsHtml };
}

const draw = (you: string, bots: LobbyBots | null = PLAY): Drawn =>
	drawMembers(
		[SOL, LUNA, BOT].map((each) => ({ ...each, you: each.id === you })),
		bots,
	);

/** The chip's words, as a row's text has them: shown, then said. */
const chip = (level: number, locale: Locale = 'en') => {
	const say = translator(locale);
	return `${say('member.level', { level })} ${say('member.levelLabel', { level })}`;
};

describe('LobbyPlayers', () => {
	it('lists everyone in the room’s order, with their level and what each one is in words', () => {
		expect(draw(LUNA.id).rows).toEqual([
			`Sol ${chip(7)} ${t('member.host')}`,
			`${t('kit.you', { name: 'Luna' })} ${t('member.away')}`,
			`Robotina ${t('member.bot')}`,
		]);
	});

	it('shows the level right after the name, and none for a bot or one without a level', () => {
		const { rowsHtml } = draw(LUNA.id);
		const [sol = '', luna = '', bot = ''] = rowsHtml;
		expect(levelIn(sol)).toBeGreaterThan(-1);
		expect(sol.indexOf('Sol')).toBeLessThan(levelIn(sol));
		expect(levelIn(sol)).toBeLessThan(sol.indexOf(t('member.host')));
		expect(levelIn(luna)).toBe(-1);
		expect(levelIn(bot)).toBe(-1);
	});

	it('marks the host with the crown, on a chip, as every mark of a row is', () => {
		const [sol = '', luna = '', bot = ''] = draw(LUNA.id).rowsHtml;
		const chips = (row: string) => row.match(/class="chip[\s"]/g)?.length ?? 0;
		// Sol: the level and "Host"; Luna: "Away"; the bot: "Bot".
		expect([sol, luna, bot].map(chips)).toEqual([2, 1, 1]);
		const crown = ICONS.crown[0] ?? '';
		expect([sol, luna, bot].map((row) => row.includes(crown))).toEqual([true, false, false]);
	});

	it.each(LOCALES)('says the level to screen readers in words, in %s', (locale) => {
		const say = translator(locale);
		const { rows, rowsHtml } = drawMembers([SOL], PLAY, locale);
		expect(rows[0]).toContain(chip(7, locale));
		expect(rowsHtml[0]).toContain(
			`<span aria-hidden="true">${say('member.level', { level: 7 })}</span>`,
		);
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

	it('warns one person with a bot that plays that the game is practice, beside a bot’s icon', () => {
		const alone = { ...SOL, you: true };
		const { html } = drawMembers([alone, BOT]);
		const line = html.match(/<p class="practice[^"]*">(.*?)<\/p>/s)?.[1] ?? '';
		expect(line).toContain(t('lobby.botsPractice'));
		expect(line).toMatch(/<svg[^>]*aria-hidden="true"/);
		// Not with two people, not where bots only watch, and not without bots.
		const people = [alone, member('p-mar', 'Mar')];
		expect(drawMembers([...people, BOT]).html).not.toContain(t('lobby.botsPractice'));
		expect(drawMembers([alone, BOT], { more: true, watch: true }).html).not.toContain(
			t('lobby.botsPractice'),
		);
		expect(drawMembers([alone]).html).not.toContain(t('lobby.botsPractice'));
	});
});
