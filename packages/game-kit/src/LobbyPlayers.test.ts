// Who's in the room, as a game's lobby lists them, drawn to HTML: everyone in the room's order with
// their level and what they are in words, and the host's way to take bots out, only where the room
// tells its bots.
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
	// Whoever leads the lobby, as the app's rule says: in these rooms of friends, their host.
	leading = members.some((member) => member.host && member.you),
): Drawn {
	const html = render(LobbyPlayers, {
		props: { kit: translator(locale), members, bots, leading, onRemoveBot() {} },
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

	it('lets the host take each bot out', () => {
		const { html } = draw(SOL.id);
		expect(html).toContain(`aria-label="${t('member.removeBot', { name: 'Robotina' })}"`);
		expect(html.match(DROPS)).toHaveLength(1);
	});

	it('gives no one else a way to take a bot out', () => {
		expect(draw(LUNA.id).html).not.toMatch(DROP);
	});

	it('takes no bots out while the room tells none, as during a game', () => {
		expect(draw(SOL.id, null).html).not.toMatch(DROP);
	});

	it('lets anyone who leads a public room’s lobby, which has no host, take each bot out', () => {
		const open = [SOL, LUNA, BOT].map((each) => ({ ...each, host: false, you: each === LUNA }));
		const { html, rows } = drawMembers(open, PLAY, 'en', true);
		expect(html.match(DROPS)).toHaveLength(1);
		expect(rows.join(' ')).not.toContain(t('member.host'));
		expect(drawMembers(open, PLAY, 'en', false).html).not.toMatch(DROP);
	});
});
