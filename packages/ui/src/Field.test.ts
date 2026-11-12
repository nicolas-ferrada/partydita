// The field drawn to HTML: its label for its input, its hint and what's wrong said with it, what's
// wrong heard as it shows, the round button inside its end, a button beside it, what else an input
// takes passed on to it, and while it can't be typed in.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Field from './Field.svelte';
import { ICONS } from './icons';

type Props = Parameters<typeof Field>[1];

const draw = (props: Omit<Props, 'label'> = {}) =>
	render(Field, { props: { label: 'Your nickname', ...props } }).body.replace(/<!--.*?-->/g, '');

const inputOf = (html: string) => html.match(/<input[^>]*>/)?.[0] ?? '';

describe('Field', () => {
	it('labels its input, which holds its value', () => {
		const html = draw({ value: 'Beto' });
		const id = /\sid="([^"]+)"/.exec(inputOf(html))?.[1];
		expect(html).toMatch(new RegExp(`<label[^>]*for="${id}"[^>]*>Your nickname<`));
		expect(inputOf(html)).toContain('value="Beto"');
		expect(inputOf(html)).toContain('type="text"');
	});

	it('says its hint with it, and nothing of what’s wrong while nothing is', () => {
		const html = draw({ hint: 'Up to 24 characters.' });
		const said = /aria-describedby="([^"]+)"/.exec(inputOf(html))?.[1];
		expect(html).toMatch(new RegExp(`id="${said}"[^>]*>Up to 24 characters.<`));
		expect(inputOf(html)).not.toContain('aria-invalid');
		expect(html).not.toContain('role="alert"');
		expect(inputOf(draw())).not.toContain('aria-describedby');
	});

	it('says what’s wrong with it as it shows, with its hint, and marks it so', () => {
		const html = draw({ hint: 'Up to 24 characters.', error: 'That one is taken.' });
		const input = inputOf(html);
		expect(input).toContain('aria-invalid="true"');
		const said = /aria-describedby="([^"]+)"/.exec(input)?.[1]?.split(' ') ?? [];
		expect(said).toHaveLength(2);
		expect(html).toMatch(new RegExp(`id="${said[1]}"[^>]*role="alert"[^>]*>That one is taken.<`));
	});

	it('draws a round button inside its end, named for screen readers', () => {
		const html = draw({ action: { icon: 'dice', label: 'Another nickname', onclick() {} } });
		expect(html).toMatch(/<button[^>]*aria-label="Another nickname"/);
		for (const d of ICONS.dice) expect(html).toContain(`d="${d}"`);
		expect(draw()).not.toContain('<button');
	});

	it('draws a button beside it, after the input', () => {
		const beside = createRawSnippet(() => ({
			render: () => '<button type="button">Save</button>',
		}));
		const html = draw({ beside });
		expect(html.indexOf('<input')).toBeLessThan(html.indexOf('Save'));
	});

	it('passes on to its input what else it takes', () => {
		const input = inputOf(draw({ maxlength: 24, autocomplete: 'nickname', enterkeyhint: 'done' }));
		expect(input).toContain('maxlength="24"');
		expect(input).toContain('autocomplete="nickname"');
		expect(input).toContain('enterkeyhint="done"');
	});

	it('is out of reach while it can’t be typed in, its round button too', () => {
		const html = draw({
			disabled: true,
			action: { icon: 'dice', label: 'Another nickname', onclick() {} },
		});
		expect(inputOf(html)).toMatch(/\sdisabled[\s=>]/);
		expect(html.match(/<button[^>]*>/)?.[0]).toMatch(/\sdisabled[\s=>]/);
		expect(inputOf(draw())).not.toMatch(/\sdisabled[\s=>]/);
	});
});
