// A place that waits, drawn to HTML as the page first draws it: the words that say what's on its
// way, for screen readers alone, and its shape unseen yet, holding its place, since a wait shows its
// shape only once it lasts (its timing is core's `createWait`'s, on a fake clock); the shape at once
// where it showed already; and what came, with nothing of the wait. And a shape's pieces, which
// screen readers skip.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Skeleton from './Skeleton.svelte';
import SkeletonRows from './SkeletonRows.svelte';
import Wait from './Wait.fixture.svelte';

type Props = Parameters<typeof Wait>[1];

const draw = (props: Props) => render(Wait, { props }).body.replace(/<!--.*?-->/g, '');

const LABEL = 'Loading your profile…';

describe('Wait', () => {
	it('says what is on its way to screen readers alone, its shape holding its place unseen', () => {
		const html = draw({ label: LABEL });
		expect(html).toMatch(new RegExp(`<p class="words[^"]*" role="status">${LABEL}</p>`));
		expect(html).toMatch(
			/<div class="shape unseen[^"]*" aria-hidden="true" inert=""><span class="shape-mark/,
		);
		expect(html).not.toContain('came-mark');
	});

	it('shows the shape at once, out of everyone’s reach, where it showed already', () => {
		const html = draw({ label: LABEL, shown: true });
		expect(html).toContain(LABEL);
		// Inert too: a part of it that scrolls, as a strip of games wider than the screen, would
		// otherwise be a Tab stop of its own, with nothing to press.
		expect(html).toMatch(
			/<div class="shape[^"]*" aria-hidden="true" inert=""><span class="shape-mark/,
		);
		expect(html).not.toContain('unseen');
	});

	it('shows what came, and nothing of the wait', () => {
		const html = draw({ value: 'Ana', label: LABEL, shown: true });
		expect(html).toMatch(/<div class="came[^"]*"><span class="came-mark[^"]*">Ana<\/span><\/div>/);
		expect(html).not.toContain(LABEL);
		expect(html).not.toContain('shape-mark');
	});

	it('shows nothing once it waits no more with nothing come, as where it failed', () => {
		expect(draw({ waiting: false, label: LABEL, shown: true })).toBe('');
	});

	it('waits while its holder says so where nothing comes in it, as beside a game’s stage', () => {
		const html = draw({ waiting: true, label: LABEL, shown: true });
		expect(html).toContain(LABEL);
		expect(html).toContain('shape-mark');
		expect(draw({ waiting: false, label: LABEL })).toBe('');
	});
});

describe('a shape’s pieces', () => {
	it('are each hidden from screen readers', () => {
		const pieces = [
			render(Skeleton, { props: { text: 'body', width: '60%' } }).body,
			render(Skeleton, { props: { round: true, width: '44px' } }).body,
			render(Skeleton, { props: { height: '52px', radius: 'buttonSmall' } }).body,
			render(SkeletonRows, { props: { count: 3, face: 40, end: true } }).body,
		];
		for (const html of pieces) {
			const opened = [...html.matchAll(/<(span|div)\b[^>]*>/g)].map(([tag]) => tag);
			expect(opened.length).toBeGreaterThan(0);
			// Every piece, or the group that holds them.
			expect(opened[0]).toContain('aria-hidden="true"');
		}
	});

	it('draws a line of words in its step of the type scale, and a block at one of the theme’s radii', () => {
		expect(render(Skeleton, { props: { text: 'buttonSmall' } }).body).toContain(
			'font: var(--ui-text-button-small)',
		);
		expect(render(Skeleton, { props: { height: '52px', radius: 'buttonSmall' } }).body).toContain(
			'border-radius: var(--ui-radius-button-small)',
		);
	});

	it('draws as many rows as asked for', () => {
		const html = render(SkeletonRows, { props: { count: 4 } }).body;
		expect(html.match(/class="row\b/g)).toHaveLength(4);
	});
});
