// The scoreboard drawn to HTML from fake totals, as a game's view gives them: it orders and ties
// them as the server counted them, never adding anything up, marks the player and the winners, and
// keeps those who left and the audience's seat.
import { translator } from '@partydita/core';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import type { GameSeat } from './context';
import Scoreboard from './Scoreboard.svelte';

const t = translator('en');

// A preset's avatar, an icon with no letter in it, so that a row's text is only the board's.
const seat = (id: string, name: string, away = false): GameSeat => ({
	id,
	name,
	avatar: 'p:rocket',
	bot: false,
	away,
});

const SEATS = [seat('p-ana', 'Ana'), seat('p-beto', 'Beto'), seat('p-caro', 'Caro', true)];

interface Drawn {
	readonly html: string;
	/** Each row's text, top to bottom, its parts apart by single spaces. */
	readonly rows: readonly string[];
}

function draw(props: {
	totals: Readonly<Record<string, number>>;
	points?: Readonly<Record<string, number>>;
	seats?: readonly GameSeat[];
	you?: string;
	winners?: readonly string[];
}): Drawn {
	const html = render(Scoreboard, {
		props: { t, seats: SEATS, you: 'p-beto', ...props },
	}).body.replace(/<!--.*?-->/g, '');
	const rows = [...html.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map(([, row]) =>
		(row ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim(),
	);
	return { html, rows };
}

describe('Scoreboard', () => {
	it('orders the totals as the server counted them, the round’s points beside them', () => {
		const { rows } = draw({
			totals: { 'p-ana': 3, 'p-beto': 7, 'p-caro': 5 },
			points: { 'p-beto': 2, 'p-caro': 1 },
		});
		expect(rows).toEqual([
			`1 ${t('scoreboard.place', { place: 1 })} Beto ${t('scoreboard.you')} ${t('scoreboard.plus', { points: 2 })} ${t('scoreboard.round', { points: 2 })} 7 ${t('scoreboard.total', { points: 7 })}`,
			`2 ${t('scoreboard.place', { place: 2 })} Caro ${t('scoreboard.away')} ${t('scoreboard.plus', { points: 1 })} ${t('scoreboard.round', { points: 1 })} 5 ${t('scoreboard.total', { points: 5 })}`,
			`3 ${t('scoreboard.place', { place: 3 })} Ana 3 ${t('scoreboard.total', { points: 3 })}`,
		]);
	});

	it('shows equal totals as a tie, sharing a place', () => {
		const { rows } = draw({ totals: { 'p-caro': 4, 'p-ana': 4, 'p-beto': 2 } });
		expect(rows[0]).toMatch(new RegExp(`^1 ${t('scoreboard.tied', { place: 1 })} Ana `));
		expect(rows[1]).toMatch(new RegExp(`^1 ${t('scoreboard.tied', { place: 1 })} Caro `));
		expect(rows[2]).toMatch(new RegExp(`^3 ${t('scoreboard.place', { place: 3 })} Beto `));
	});

	it('keeps those who left and the audience’s seat, with their points', () => {
		const { rows, html } = draw({
			totals: { 'p-ana': 1, 'p-gone': 6, [AUDIENCE_SEAT]: 2 },
		});
		expect(rows[0]).toContain(`${t('scoreboard.gone')} 6 ${t('scoreboard.total', { points: 6 })}`);
		expect(rows[1]).toContain(
			`${t('scoreboard.audience')} 2 ${t('scoreboard.total', { points: 2 })}`,
		);
		expect(rows[2]).toContain(`Ana 1 ${t('scoreboard.total', { points: 1 })}`);
		// Only those who play have a face.
		expect(html.match(/class="avatar/g)).toHaveLength(1);
	});

	it('marks the player, and the winners as the server names them, in words', () => {
		const { html, rows } = draw({
			totals: { 'p-ana': 5, 'p-beto': 5, 'p-caro': 1 },
			winners: ['p-ana', 'p-beto'],
		});
		expect(rows[0]).toContain(`Ana ${t('scoreboard.winner')}`);
		expect(rows[1]).toContain(`Beto ${t('scoreboard.you')} · ${t('scoreboard.winner')}`);
		expect(rows[2]).not.toContain(t('scoreboard.winner'));
		expect(html.match(/<li class="[^"]*\byou\b/g)).toHaveLength(1);
		expect(html.match(/<li class="[^"]*\btop\b/g)).toHaveLength(2);
	});

	it('names the winners the server names, even a total that isn’t the highest', () => {
		// The server may break a tie, or leave out one who left: the board marks whom it names.
		const { rows } = draw({ totals: { 'p-gone': 9, 'p-ana': 5 }, winners: ['p-ana'] });
		expect(rows[0]).not.toContain(t('scoreboard.winner'));
		expect(rows[1]).toContain(t('scoreboard.winner'));
	});

	it('lists twelve players, in order', () => {
		const seats = Array.from({ length: 12 }, (_, i) => seat(`p-${i}`, `Player ${i}`));
		const totals = Object.fromEntries(seats.map(({ id }, i) => [id, i % 4]));
		const { rows } = draw({ totals, seats, you: 'p-5' });
		expect(rows).toHaveLength(12);
		const places = rows.map((row) => Number(row.split(' ')[0]));
		expect(places).toEqual([1, 1, 1, 4, 4, 4, 7, 7, 7, 10, 10, 10]);
		expect(rows[0]).toContain('Player 3 ');
		expect(rows[11]).toContain('Player 8 ');
	});
});
