// The dialog drawn to HTML: as it opens, a modal dialog, or an alert where it asks first, named by
// its title or by what its holder names, ready to take the focus on itself (layer.test.ts); its
// words and its actions at its foot; and how it closes, by a tap on the veil, unless a stray tap
// would cost something.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Dialog from './Dialog.svelte';

type Props = Partial<Omit<Parameters<typeof Dialog>[1], 'children'>>;

const WORDS = createRawSnippet(() => ({ render: () => '<p id="words">Leaving costs it.</p>' }));
const ACTIONS = createRawSnippet(() => ({
	render: () =>
		'<span><button type="button">Leave</button><button type="button">Stay</button></span>',
}));

const draw = (props: Props = {}) =>
	render(Dialog, {
		props: {
			title: 'Leave this room?',
			close: 'Stay',
			onClose() {},
			children: WORDS,
			actions: ACTIONS,
			...props,
		},
	}).body.replace(/<!--.*?-->/g, '');

/** The dialog's own opening tag. */
const dialog = (html: string) => /<div[^>]*class="dialog[^"]*"[^>]*>/.exec(html)?.[0] ?? '';

describe('Dialog', () => {
	it('opens as a modal dialog named by its title, ready to take the focus', () => {
		const html = draw();
		const tag = dialog(html);
		expect(tag).toContain('role="dialog"');
		expect(tag).toContain('aria-modal="true"');
		expect(tag).toContain('tabindex="-1"');
		const named = /aria-labelledby="([^"]+)"/.exec(tag)?.[1];
		expect(html).toMatch(new RegExp(`<h2 id="${named ?? '-'}"[^>]*>Leave this room\\?</h2>`));
		expect(html).not.toContain('autofocus');
	});

	it('is an alert where it asks before something happens, which its words say', () => {
		const tag = dialog(draw({ asks: true, describedby: 'words' }));
		expect(tag).toContain('role="alertdialog"');
		expect(tag).toContain('aria-describedby="words"');
	});

	it('is named by what its holder names where it draws no title', () => {
		const html = draw({ title: undefined, labelledby: 'who' });
		expect(dialog(html)).toContain('aria-labelledby="who"');
		expect(html).not.toContain('<h2');
	});

	it('says whether what it does is on its way', () => {
		expect(dialog(draw({ busy: true }))).toContain('aria-busy="true"');
	});

	it('holds its words under its title, and its actions at its foot', () => {
		const html = draw();
		const title = html.indexOf('</h2>');
		const words = html.indexOf('id="words"');
		const actions = html.indexOf('class="actions');
		expect(title).toBeGreaterThan(-1);
		expect(words).toBeGreaterThan(title);
		expect(actions).toBeGreaterThan(words);
		expect(html.slice(actions)).toContain('>Leave</button>');
		expect(draw({ actions: undefined })).not.toContain('class="actions');
	});

	it('closes by a tap on the veil, named by what it does, out of the Tab order', () => {
		const veil = /<button[^>]*class="veil[^"]*"[^>]*>/.exec(draw())?.[0] ?? '';
		expect(veil).toContain('aria-label="Stay"');
		expect(veil).toContain('tabindex="-1"');
	});

	it('keeps a tap outside from closing it where a stray tap would cost something', () => {
		const html = draw({ outsideCloses: false });
		expect(html).not.toMatch(/<button[^>]*class="veil/);
		expect(html).toMatch(/<div class="veil[^"]*">/);
	});
});
