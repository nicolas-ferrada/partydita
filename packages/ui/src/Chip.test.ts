// The chip drawn to HTML: the words it shows, and the full ones screen readers hear in their place
// where it has them; its live, primary and online forms; the audience's counter, its eye and its
// count; and within a line of words.
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Chip from './Chip.svelte';
import { ICONS } from './icons';

type Props = Parameters<typeof Chip>[1];

const draw = (props: Props) => render(Chip, { props }).body.replace(/<!--.*?-->/g, '');

/** The chip's opening tag. */
const opening = (html: string) => html.slice(0, html.indexOf('>') + 1);

const hasClass = (tag: string, name: string): boolean =>
	new RegExp(`class="([^"]*\\s)?${name}[\\s"]`).test(tag);

/** Everything screen readers read: the chip without what's hidden from them. */
const heard = (html: string) =>
	html
		.replace(/<svg[\s\S]*?<\/svg>/g, '')
		.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '')
		.replace(/<[^>]+>/g, '')
		.trim();

describe('Chip', () => {
	it('shows its words, which screen readers read where it has nothing more to say', () => {
		const html = draw({ text: 'Round 2/3' });
		expect(heard(html)).toBe('Round 2/3');
		expect(html).not.toContain('aria-hidden');
	});

	it('says its full words in place of the short ones it shows', () => {
		const html = draw({ text: 'Lv 7', label: 'Level 7' });
		expect(html).toMatch(/<span[^>]*aria-hidden="true"[^>]*>Lv 7<\/span>/);
		expect(heard(html)).toBe('Level 7');
	});

	it('is filled while someone streams, and plain otherwise', () => {
		expect(hasClass(opening(draw({ text: 'Live', live: true })), 'live')).toBe(true);
		expect(hasClass(opening(draw({ text: 'Live' })), 'live')).toBe(false);
	});

	it('is filled in the primary for what stands out, as the night’s final, and plain otherwise', () => {
		const html = draw({ text: 'Final · ×2', label: 'The night’s final', primary: true });
		expect(hasClass(opening(html), 'primary')).toBe(true);
		expect(heard(html)).toBe('The night’s final');
		expect(hasClass(opening(draw({ text: 'Final · ×2' })), 'primary')).toBe(false);
	});

	it('puts a dot before its words while someone is here', () => {
		const html = draw({ text: 'Room KMRT · 4', online: true });
		expect(html.indexOf('class="dot')).toBeGreaterThan(-1);
		expect(html.indexOf('class="dot')).toBeLessThan(html.indexOf('Room KMRT'));
		expect(draw({ text: 'Room KMRT · 4' })).not.toContain('class="dot');
	});

	it('counts the audience as the eye and its number, and says who they are', () => {
		const html = draw({ text: '3', label: '3 in the audience', icon: 'eye' });
		for (const d of ICONS.eye) expect(html).toContain(`d="${d}"`);
		expect(html).toMatch(/<svg[^>]*aria-hidden="true"/);
		expect(heard(html)).toBe('3 in the audience');
	});

	it('is no taller than the line it sits in only when it’s within one', () => {
		expect(hasClass(opening(draw({ text: 'Lv 7', inline: true })), 'inline')).toBe(true);
		expect(hasClass(opening(draw({ text: 'Lv 7' })), 'inline')).toBe(false);
	});
});
