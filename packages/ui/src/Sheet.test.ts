// The sheet drawn to HTML: as it opens, a modal dialog named by its title, which takes the focus
// on itself (layer.test.ts), with its round "Close"; how it closes, by that button and a tap on the
// veil, unless a stray tap would cost something; and what it holds, under its head.
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Sheet from './Sheet.svelte';
import { createSheetRoom, SHEET_ROOM, type SheetBox } from './sheetRoom.svelte';

type Props = Partial<Omit<Parameters<typeof Sheet>[1], 'children'>>;

const HELD = createRawSnippet(() => ({ render: () => '<p class="held">What it holds</p>' }));

const draw = (props: Props = {}) =>
	render(Sheet, {
		props: { title: 'Your profile', close: 'Close', onClose() {}, children: HELD, ...props },
	}).body.replace(/<!--.*?-->/g, '');

/** Every button's opening tag. */
const buttons = (html: string) => html.match(/<button[^>]*>/g) ?? [];

/** The sheet's own opening tag. */
const sheet = (html: string) => /<div[^>]*class="sheet[^"]*"[^>]*>/.exec(html)?.[0] ?? '';

describe('Sheet', () => {
	it('opens as a modal dialog named by its title, ready to take the focus', () => {
		const html = draw();
		const tag = sheet(html);
		expect(tag).toContain('role="dialog"');
		expect(tag).toContain('aria-modal="true"');
		expect(tag).toContain('tabindex="-1"');
		const named = /aria-labelledby="([^"]+)"/.exec(tag)?.[1];
		expect(html).toContain(`<h2 id="${named ?? ''}"`);
		expect(html).toMatch(/<h2[^>]*>Your profile<\/h2>/);
		// Nothing in it takes the focus by itself as it's drawn: the sheet does, as it opens.
		expect(html).not.toContain('autofocus');
	});

	it('says whether what it holds is on its way', () => {
		expect(sheet(draw({ busy: true }))).toContain('aria-busy="true"');
		expect(sheet(draw())).toContain('aria-busy="false"');
	});

	it('holds what it holds under its head', () => {
		const html = draw();
		expect(html.indexOf('class="held"')).toBeGreaterThan(html.indexOf('</h2>'));
		expect(html).toMatch(/<div class="body[^"]*"[^>]*><p class="held">/);
	});

	// A computer's panel draws it at its foot, while there's more below; it says nothing.
	it('ends with its fade, empty, after what it holds', () => {
		expect(draw()).toMatch(
			/<p class="held">[^<]*<\/p><\/div>\s*<div class="more[^"]*"><\/div>\s*<\/div>/,
		);
	});

	it('closes by its round button, named for screen readers, and a tap on the veil', () => {
		const all = buttons(draw());
		// The veil first, under the sheet, and out of the Tab order: Escape and B close it there.
		expect(all).toHaveLength(2);
		expect(all[0]).toMatch(/class="veil[^"]*"/);
		expect(all[0]).toContain('tabindex="-1"');
		expect(all[0]).toContain('aria-label="Close"');
		expect(all[1]).toContain('aria-label="Close"');
		expect(all[1]).not.toContain('tabindex');
	});

	it('heads a step within it with Back at its start, in Close’s place', () => {
		const html = draw({ title: 'Language', back: 'Back to Settings', onBack() {} });
		const all = buttons(html);
		// The veil, which still closes it whole, and Back, before the title.
		expect(all).toHaveLength(2);
		expect(all[0]).toMatch(/class="veil[^"]*"/);
		expect(all[1]).toContain('aria-label="Back to Settings"');
		expect(html.indexOf('aria-label="Back to Settings"')).toBeLessThan(html.indexOf('<h2'));
		// Without what it goes back with, Close stays.
		expect(buttons(draw({ back: 'Back to Settings' }))[1]).toContain('aria-label="Close"');
	});

	it('keeps a tap outside from closing it where a stray tap would cost something', () => {
		const html = draw({ outsideCloses: false });
		const all = buttons(html);
		expect(all).toHaveLength(1);
		expect(all[0]).not.toMatch(/class="veil/);
		expect(html).toMatch(/<div class="veil[^"]*">/);
	});

	it('draws its icon before its title, and what its holder puts at its head’s end', () => {
		const END = createRawSnippet(() => ({ render: () => '<span class="switch">ES | EN</span>' }));
		const html = draw({ icon: 'terms', end: END });
		const head =
			/<div class="head[^"]*">([\s\S]*?)<\/div>\s*<div class="body/.exec(html)?.[1] ?? '';
		const mark = head.indexOf('class="mark');
		expect(mark).toBeGreaterThanOrEqual(0);
		expect(mark).toBeLessThan(head.indexOf('<h2'));
		expect(head.indexOf('class="switch"')).toBeGreaterThan(head.indexOf('</h2>'));
		expect(head.indexOf('class="switch"')).toBeLessThan(head.indexOf('aria-label="Close"'));
		expect(draw()).not.toContain('class="mark');
	});

	it('draws what its holder puts in its title’s place, named by its title for screen readers', () => {
		const HEAD = createRawSnippet(() => ({
			render: () => '<h2 class="code"><span>Room</span> <span>KMRT</span></h2>',
		}));
		const html = draw({ title: 'Room KMRT', head: HEAD });
		const tag = sheet(html);
		expect(tag).toContain('aria-label="Room KMRT"');
		expect(tag).not.toContain('aria-labelledby');
		expect(html).toContain('<h2 class="code">');
		expect(html.match(/<h2/g)).toHaveLength(1);
		// Before its round "Close", the last button, after the veil's.
		expect(html.indexOf('class="code"')).toBeLessThan(html.lastIndexOf('aria-label="Close"'));
		expect(sheet(draw())).not.toContain('aria-label=');
	});

	it('draws what its holder puts over its head before it', () => {
		const LEAD = createRawSnippet(() => ({ render: () => '<img class="logo" alt="Partydita">' }));
		const html = draw({ lead: LEAD });
		expect(html).toMatch(/<div class="lead[^"]*"><img class="logo"/);
		expect(html.indexOf('class="logo"')).toBeLessThan(html.indexOf('class="head'));
		expect(draw()).not.toContain('class="lead');
	});
});

describe('a sheet with nothing that closes it', () => {
	const staying = (props: Props = {}) =>
		render(Sheet, {
			props: { title: 'What should we call you?', children: HELD, ...props },
		}).body.replace(/<!--.*?-->/g, '');

	it('stays, with no "Close" and no veil, a part of the page named by its title', () => {
		const html = staying();
		expect(buttons(html)).toEqual([]);
		expect(html).not.toContain('class="veil');
		const tag = sheet(html);
		expect(tag).toContain('role="region"');
		expect(tag).not.toContain('aria-modal');
		expect(tag).toContain('tabindex="-1"');
		const named = /aria-labelledby="([^"]+)"/.exec(tag)?.[1];
		expect(html).toContain(`<h2 id="${named ?? ''}"`);
	});

	it('stays under what its holder says covers the screen’s top', () => {
		expect(sheet(staying({ top: 120 }))).toContain('--sheet-top: 120px');
		expect(sheet(staying())).not.toContain('--sheet-top');
	});

	it('is the same sheet as a title screen’s card, with the shade a computer draws behind it', () => {
		const html = staying({ titleCard: true });
		expect(sheet(html)).toMatch(/class="sheet[^"]* card/);
		expect(sheet(html)).toContain('role="region"');
		// Before the sheet, so that it lies under it; and nothing to press.
		expect(html.indexOf('class="shade')).toBeLessThan(html.indexOf('class="sheet'));
		expect(buttons(html)).toEqual([]);
		expect(staying()).not.toContain('class="shade');
		expect(sheet(staying())).not.toMatch(/ card/);
	});

	/** The sheet drawn in a screen's room, whose box `box` says what shows over it. */
	const inRoom = (box: SheetBox) =>
		render(Sheet, {
			props: { title: 'Your profile', close: 'Close', onClose() {}, children: HELD },
			context: new Map([[SHEET_ROOM, createSheetRoom(() => box)]]),
		}).body.replace(/<!--.*?-->/g, '');

	it('lets the screen’s box show through its veil, and keeps the box clear while it shows', () => {
		const shown = inRoom('shown');
		expect(buttons(shown)[0]).toMatch(/class="veil boxed/);
		expect(sheet(shown)).toMatch(/class="sheet[^"]*\bboxed\b/);
		// Out of sight while a keyboard is open, the box leaves the sheet its room.
		const away = inRoom('away');
		expect(buttons(away)[0]).toMatch(/class="veil boxed/);
		expect(sheet(away)).not.toMatch(/class="sheet[^"]*\bboxed\b/);
		// With no box, or no room, the veil shades the screen as before.
		for (const html of [inRoom('none'), draw()]) {
			expect(buttons(html)[0]).not.toContain('boxed');
			expect(sheet(html)).not.toContain('boxed');
		}
	});

	it('shades the sheet under it, and the box, where it opens over another', () => {
		const room = createSheetRoom(() => 'shown');
		room.open();
		const html = render(Sheet, {
			props: { title: 'Your account', close: 'Close', onClose() {}, children: HELD },
			context: new Map([[SHEET_ROOM, room]]),
		}).body.replace(/<!--.*?-->/g, '');
		expect(buttons(html)[0]).toMatch(/class="veil over\b/);
		// It still keeps the box clear over it.
		expect(sheet(html)).toMatch(/class="sheet[^"]*\bboxed\b/);
		// Alone, nothing marks its veil over another.
		expect(buttons(inRoom('shown'))[0]).not.toContain('over');
	});

	it('lets the screen show through its veil while the screen says so, over another sheet too', () => {
		const room = createSheetRoom(
			() => 'none',
			() => true,
		);
		const drawnIn = (title: string) =>
			render(Sheet, {
				props: { title, close: 'Close', onClose() {}, children: HELD },
				context: new Map([[SHEET_ROOM, room]]),
			}).body.replace(/<!--.*?-->/g, '');
		// Still a button, which a tap outside closes the sheet with.
		expect(buttons(drawnIn('Your profile'))[0]).toMatch(/class="veil[^"]*\bclear\b/);
		expect(buttons(drawnIn('Your account'))[0]).toMatch(/class="veil over[^"]*\bclear\b/);
		// Unless the screen says so, it shades it.
		for (const html of [inRoom('none'), inRoom('shown'), draw()])
			expect(buttons(html)[0]).not.toContain('clear');
	});
});
