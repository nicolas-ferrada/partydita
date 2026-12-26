// game-kit's pieces for the typing games, drawn to HTML: the header's lead and its title drawn by
// the game, the timer urgent from the seconds a phase says, a header with no row under its title,
// the highlighted panels, the buttons' looks and the pair of equal weight, the frame's foot and
// what stays under the phase, the ranked list's rows at the game's height, the points as a game
// words them, and the shake.
import { translator } from '@partydita/core';
import { createRawSnippet, type Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { COLUMN_WIDTH, SIDE_WIDTH } from './column';
import type { GameSeat } from './context';
import Frame from './Frame.svelte';
import GameButton from './GameButton.svelte';
import Header from './Header.svelte';
import { ICONS } from './icons';
import Panel from './Panel.svelte';
import RankedList from './RankedList.svelte';
import ScoreChip from './ScoreChip.svelte';
import ScoreSheet from './ScoreSheet.svelte';
import Shake from './Shake.svelte';

const kit = translator('en');

/** A snippet that draws `html`, as a game's would. */
const snippet = (html: string) => createRawSnippet(() => ({ render: () => html }));

/** A snippet that draws a row's id, points and place, as a game's ranked list would. */
const rowSnippet = createRawSnippet(
	(id: () => string, points: () => number, place: () => number) => ({
		render: () => `<span class="row">${id()} ${points()} ${place()}</span>`,
	}),
);

/** `component` drawn to HTML with `props`, without Svelte's markers. */
function draw<Props extends Record<string, unknown>>(
	component: Component<Props>,
	props: Props,
): string {
	return render(component, { props }).body.replace(/<!--.*?-->/gs, '');
}

/** Whether `html` has an element with `name` among its classes. */
const hasClass = (html: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(html);

/** A server's clock stopped at 0, so that a deadline is that many milliseconds away. */
const clock = { now: () => 0 };

const pts = (count: number): string => `${count} pts`;

describe('Header', () => {
	const header = (extra: Record<string, unknown> = {}) =>
		draw(Header as Component<Record<string, unknown>>, {
			kit,
			title: 'Write!',
			deadline: 8_000,
			clock,
			...extra,
		});

	it('draws the lead before the title and the row under it, beside both', () => {
		const html = header({ lead: snippet('<span class="letter">M</span>') });
		expect(hasClass(html, 'lead')).toBe(true);
		expect(html.indexOf('class="letter"')).toBeLessThan(html.indexOf('<h2'));
		expect(hasClass(header(), 'lead')).toBe(false);
	});

	it('draws the title as the game draws it, where it draws its own', () => {
		const html = header({ title: snippet('<span class="chip">Your turn!</span>') });
		expect(html).toMatch(/<h2[^>]*>\s*<span class="chip">Your turn!<\/span>\s*<\/h2>/);
		expect(header()).toMatch(/<h2[^>]*>Write!<\/h2>/);
	});

	it('keeps to one row in a round, under the match’s banner, and to its rows elsewhere', () => {
		expect(hasClass(header({ asRound: true }), 'lean')).toBe(true);
		expect(hasClass(header(), 'lean')).toBe(false);
	});

	it('turns the timer urgent under the seconds the phase says, and under 5 otherwise', () => {
		expect(hasClass(header({ urgentUnder: 10 }), 'urgent')).toBe(true);
		expect(hasClass(header(), 'urgent')).toBe(false);
		expect(hasClass(header({ deadline: 4_000 }), 'urgent')).toBe(true);
	});

	it('draws the timer as its clock and the seconds left, and nothing else', () => {
		const timer = /<span class="timer[^"]*"[^>]*>([\s\S]*?)<\/span>\s*<\/div>/.exec(header())?.[1];
		expect(timer).toBeDefined();
		expect(timer).toContain('<svg');
		expect(timer).toContain(`>${kit('kit.seconds', { seconds: 8 })}<`);
		expect(timer).not.toMatch(/<progress|role="progressbar"|class="(?:bar|track)/);
		expect(header()).toContain(`aria-label="${kit('kit.secondsLeft', { seconds: 8 })}"`);
	});

	it('draws the category on its own line under the title, with its icon, where the game has one', () => {
		const html = header({
			aside: 'Round 2/3',
			category: { icon: ICONS.star, name: 'Fruits & vegetables' },
		});
		const line = /<p class="category[^"]*">([\s\S]*?)<\/p>/.exec(html);
		expect(line?.[1]).toContain('<svg');
		expect(line?.[1]).toMatch(/<span class="name[^"]*">Fruits &amp; vegetables<\/span>/);
		expect(html.indexOf('class="category')).toBeGreaterThan(html.indexOf('Round 2/3'));
		expect(html.indexOf('class="category')).toBeLessThan(html.indexOf('class="tools'));
		expect(header()).not.toContain('class="category');
	});

	it('leaves no empty row where it has no points, timer or rules, as the night’s awards’', () => {
		expect(hasClass(header({ deadline: null }), 'tools')).toBe(false);
		const ended = header({ deadline: null, aside: snippet('<button>End game</button>') });
		expect(hasClass(ended, 'tools')).toBe(false);
		expect(ended.indexOf('<button>End game')).toBeGreaterThan(ended.indexOf('<h2'));
		expect(hasClass(header(), 'tools')).toBe(true);
		expect(hasClass(header({ deadline: null, score: snippet('<b>12</b>') }), 'tools')).toBe(true);
		expect(hasClass(header({ deadline: null, help: snippet('<b>?</b>') }), 'tools')).toBe(true);
	});
});

describe('Panel', () => {
	const children = snippet('<p>STOP!</p>');

	it('rings a highlight in yellow where it says, and in pink otherwise', () => {
		const yellow = draw(Panel, { highlight: true, yellow: true, children });
		expect(hasClass(yellow, 'highlight')).toBe(true);
		expect(hasClass(yellow, 'yellow')).toBe(true);
		expect(hasClass(draw(Panel, { highlight: true, children }), 'yellow')).toBe(false);
	});
});

describe('GameButton', () => {
	const children = snippet('<span>STOP!</span>');
	const onclick = () => {};
	const LOOKS = ['primary', 'secondary', 'link', 'danger'] as const;

	it('draws the main action in the primary by default, as a button', () => {
		const html = draw(GameButton, { onclick, children });
		expect(html).toMatch(/^<button type="button"/);
		expect(hasClass(html, 'primary')).toBe(true);
		for (const look of LOOKS.slice(1)) expect(hasClass(html, look), look).toBe(false);
	});

	it('draws each look it’s given, and that one alone', () => {
		for (const look of LOOKS) {
			const html = draw(GameButton, { onclick, children, look });
			expect(
				LOOKS.filter((each) => hasClass(html, each)),
				look,
			).toEqual([look]);
		}
	});

	it('draws its icon before its words, and none where it has none', () => {
		const html = draw(GameButton, { onclick, children, look: 'secondary', icon: ICONS.lightbulb });
		expect(html.indexOf('<svg')).toBeGreaterThan(-1);
		expect(html.indexOf('<svg')).toBeLessThan(html.indexOf('STOP!'));
		expect(html).toContain('width="18"');
		expect(draw(GameButton, { onclick, children })).not.toContain('<svg');
	});

	it('draws a small one where it says, in any look', () => {
		for (const look of LOOKS) {
			const html = draw(GameButton, { onclick, children, look, small: true });
			expect(hasClass(html, 'small'), look).toBe(true);
			expect(hasClass(html, look), look).toBe(true);
		}
		expect(hasClass(draw(GameButton, { onclick, children }), 'small')).toBe(false);
	});

	it('draws both of a pair of equal weight alike, the secondary whatever its look, its words on a line that fits', () => {
		const drawn = LOOKS.map((look) => draw(GameButton, { onclick, children, paired: true, look }));
		for (const html of drawn) {
			expect(html).toMatch(/^<button type="button"/);
			expect(hasClass(html, 'paired')).toBe(true);
			expect(LOOKS.filter((look) => hasClass(html, look))).toEqual(['secondary']);
			// The words in their own line, in the room it measures inside the button.
			expect(html).toMatch(
				/<span class="room[^"]*">\s*<span class="fit[^"]*">\s*<span>STOP!<\/span>\s*<\/span>\s*<\/span>\s*<\/button>$/,
			);
		}
		expect(new Set(drawn).size).toBe(1);
	});

	it('keeps a paired action’s icon on the line that fits, before its words', () => {
		const html = draw(GameButton, { onclick, children, paired: true, icon: ICONS.lightbulb });
		const fit = html.indexOf('class="fit');
		expect(fit).toBeGreaterThan(-1);
		expect(html.indexOf('<svg')).toBeGreaterThan(fit);
		expect(html.indexOf('<svg')).toBeLessThan(html.indexOf('STOP!'));
	});

	it('draws an action that isn’t paired as before: its words straight in the button', () => {
		for (const look of LOOKS) {
			const html = draw(GameButton, { onclick, children, look });
			expect(hasClass(html, 'paired')).toBe(false);
			expect(html).not.toContain('class="room');
			expect(html).not.toContain('class="fit');
			expect(html).toMatch(/<button[^>]*>\s*<span>STOP!<\/span>\s*<\/button>$/);
		}
	});
});

describe('Frame', () => {
	const frame = (extra: Record<string, unknown> = {}) =>
		draw(Frame as Component<Record<string, unknown>>, {
			kit,
			live: true,
			enter: 'writing:1',
			header: snippet('<h2>Write!</h2>'),
			children: snippet('<p class="phase">fields</p>'),
			...extra,
		});

	it('keeps the foot under the body, out of what scrolls', () => {
		const html = frame({ foot: snippet('<div class="bar">STOP!</div>') });
		const body = html.indexOf('class="body');
		const foot = html.indexOf('class="foot');
		expect(body).toBeGreaterThan(-1);
		expect(foot).toBeGreaterThan(html.indexOf('class="phase"'));
		// The body closes before the foot opens: the foot is the body's sibling, not inside it.
		const between = html.slice(body, foot);
		const opened = (between.match(/<div/g) ?? []).length;
		const closed = (between.match(/<\/div>/g) ?? []).length;
		expect(closed).toBe(opened);
		expect(html.indexOf('class="bar"')).toBeGreaterThan(foot);
	});

	it('draws no foot where the game has none', () => {
		expect(hasClass(frame(), 'foot')).toBe(false);
	});

	it('draws what stays under the phase in what scrolls, outside what comes in again', () => {
		const html = frame({ after: snippet('<button class="next">Next</button>') });
		const opening = (name: string): number => html.lastIndexOf('<div', html.indexOf(name));
		const body = opening('class="body');
		const enter = opening('class="enter');
		const next = html.indexOf('class="next"');
		expect(next).toBeGreaterThan(html.indexOf('class="phase"'));
		// What comes in again has closed by then: "Next" is its sibling, inside the body.
		const between = html.slice(enter, next);
		expect((between.match(/<\/div>/g) ?? []).length).toBe((between.match(/<div/g) ?? []).length);
		const rest = html.slice(body, next);
		expect((rest.match(/<\/div>/g) ?? []).length).toBeLessThan((rest.match(/<div/g) ?? []).length);
		expect(hasClass(html, 'foot')).toBe(false);
		expect(frame()).not.toContain('class="next"');
	});

	it('leaves less room under the phase on a short place, as the production client', () => {
		expect(frame({ short: true })).toContain('class="body short ');
		expect(frame()).not.toContain('class="body short ');
	});

	it('lays the foot beside the header and the body where the game says, wider', () => {
		const foot = snippet('<div class="keys">Q</div>');
		const beside = frame({ foot, side: true });
		expect(hasClass(beside, 'side')).toBe(true);
		expect(beside).toContain(
			`max-width: min(var(--kit-room, 100%), ${COLUMN_WIDTH + SIDE_WIDTH}px)`,
		);
		expect(beside.indexOf('class="keys"')).toBeGreaterThan(beside.indexOf('class="phase"'));
		const under = frame({ foot });
		expect(hasClass(under, 'side')).toBe(false);
		expect(under).toContain(`max-width: var(--kit-column, ${COLUMN_WIDTH}px)`);
	});
});

describe('RankedList', () => {
	const ids = ['a', 'b', 'c'];
	const before = { a: 0, b: 2, c: 1 };
	const after = { a: 3, b: 2, c: 1 };

	/** Each row's place in one column and in two, and its side in two, by its id. */
	const placesOf = (html: string): Record<string, number[]> =>
		Object.fromEntries(
			[
				...html.matchAll(
					/--ranked-one: (\d+); --ranked-two: (\d+); --ranked-side: (\d+);"><span class="row">(\w+)/g,
				),
			].map(([, one, two, side, id]) => [id, [Number(one), Number(two), Number(side)]]),
		);

	it('moves rows of the height the game says, as many rows as it takes in one column and in two', () => {
		const html = draw(RankedList, { ids, before, after, row: rowSnippet, rowHeight: 34 });
		expect(html).toContain('--ranked-row: 34px; --ranked-rows-one: 3; --ranked-rows-two: 2;');
	});

	it('keeps the production client’s round result height by default', () => {
		const html = draw(RankedList, { ids, before, after, row: rowSnippet });
		expect(html).toContain('--ranked-row: 46px;');
	});

	it('gives each row its place as they stood before, in one column and in two, row by row', () => {
		const html = draw(RankedList, { ids, before, after, row: rowSnippet });
		expect(placesOf(html)).toEqual({ b: [0, 0, 0], c: [1, 0, 1], a: [2, 1, 0] });
		// Each row is handed its place, from 1, as its points count.
		expect(html).toContain('<span class="row">a 0 3</span>');
	});

	it('draws them where they stood before on its first frame, whatever change it shows', () => {
		const html = draw(RankedList, { ids, before, after, row: rowSnippet, change: 'turned' });
		expect(placesOf(html)).toEqual({ b: [0, 0, 0], c: [1, 0, 1], a: [2, 1, 0] });
	});
});

describe('points as a game words them', () => {
	const seat: GameSeat = {
		id: 'a',
		name: 'Ana',
		avatar: 'p:rocket',
		character: { body: 'pink', accessory: 'none', accent: 'pink' },
		bot: false,
		away: false,
	};

	it('writes the score chip’s total the game’s way, and game-kit’s by default', () => {
		expect(draw(ScoreChip, { kit, total: 12, onopen() {}, points: pts })).toContain('12 pts');
		const html = draw(ScoreChip, { kit, total: 12, onopen() {} });
		expect(html).toContain(kit('kit.points', { count: 12 }));
	});

	it('writes everyone’s points the game’s way, and game-kit’s by default', () => {
		const rows = [{ id: 'a', seat, name: 'Ana', total: 7 }];
		const sheet = { kit, rows, claimBack: () => () => {}, onclose() {} };
		expect(draw(ScoreSheet, { ...sheet, points: pts })).toContain('7 pts');
		expect(draw(ScoreSheet, sheet)).toContain(kit('kit.points', { count: 7 }));
	});
});

describe('Shake', () => {
	it('holds what it shakes, in place until it moves', () => {
		const html = draw(Shake, { trigger: 1, children: snippet('<p class="balloon">o</p>') });
		expect(html).toMatch(/^<div class="shake[^"]*"><p class="balloon">o<\/p><\/div>$/);
	});
});
