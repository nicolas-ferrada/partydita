// A drawing's step drawn to HTML: the report and the hiding at its foot, each asking first, and
// what shows in its place once it's gone, hidden by the host or reported by the player.
import type { DoodleDrawingStep, DoodleStep } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { CARO, NOW, SEATS, translatorOf } from '../fixtures';
import type { Gone } from '../moderation';
import type { Play } from '../play';
import { en } from '../texts/en';
import StepCard from './StepCard.svelte';

const t = translatorOf(en);

// What a step reads of the game's screen: its texts, who's who, the drawings and the clock.
const play = {
	t,
	nameOf: (id: string) => SEATS.find((seat) => seat.id === id)?.name ?? id,
	seatOf: (id: string) => SEATS.find((seat) => seat.id === id),
	blobs: { get: () => new Promise(() => {}) },
	clock: { now: () => NOW },
} as unknown as Play;

const caros: DoodleDrawingStep = {
	kind: 'drawing',
	by: CARO,
	filled: false,
	drawing: '1:1',
	hidden: false,
};

const NO_LIKE = { count: 0, mine: false, may: false, disabled: false, onlike() {} };

const draw = (
	step: DoodleStep,
	{
		gone = null,
		report = null,
		hide = null,
		live = true,
		like = NO_LIKE,
	}: {
		gone?: Gone | null;
		report?: (() => void) | null;
		hide?: (() => void) | null;
		live?: boolean;
		like?: typeof NO_LIKE;
	} = {},
): string =>
	render(StepCard, {
		props: {
			step,
			index: 1,
			play,
			live,
			replay: null,
			lit: undefined,
			rescued: null,
			like,
			gone,
			moderate: { report, hide, hiding: false },
		},
	}).body;

const escaped = (text: string): string => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const caro = t('reveal.drew', { name: 'Caro' });
/** A button by its name, whole. */
const button = (html: string, name: string): string =>
	html.match(new RegExp(`<button[^>]*aria-label="${escaped(name)}"[^>]*>`))?.[0] ?? '';

describe('a drawing’s step', () => {
	it('names its report and its hiding by the step, each asking first', () => {
		const html = draw(caros, { report() {}, hide() {} });
		for (const name of [t('reveal.reportOf', { step: caro }), t('reveal.hideOf', { step: caro })]) {
			expect(button(html, name), name).toContain('aria-haspopup="dialog"');
			expect(button(html, name), name).not.toContain('disabled');
		}
	});

	it('offers neither where the player may not', () => {
		const html = draw(caros);
		expect(html).not.toContain(escaped(t('reveal.reportOf', { step: caro })));
		expect(html).not.toContain(escaped(t('reveal.hideOf', { step: caro })));
	});

	it('takes no press while the room opens again', () => {
		const html = draw(caros, { report() {}, hide() {}, live: false });
		expect(button(html, t('reveal.reportOf', { step: caro }))).toContain('disabled');
		expect(button(html, t('reveal.hideOf', { step: caro }))).toContain('disabled');
	});

	it('says the player reported it in its place, on their screen, with nothing to press', () => {
		const like = { ...NO_LIKE, count: 2, may: true };
		const html = draw(caros, { gone: 'reported', report() {}, hide() {}, like });
		expect(html).toContain(escaped(t('reveal.reported')));
		expect(html).toContain(escaped(caro));
		expect(html).not.toContain('role="img"');
		expect(html).not.toContain('<button');
	});

	it('says the host hid it in its place, under who drew it', () => {
		const hidden: DoodleStep = { ...caros, drawing: null, hidden: true };
		const html = draw(hidden, { gone: 'hidden' });
		expect(html).toContain(escaped(t('reveal.hidden')));
		expect(html).toContain(escaped(caro));
		expect(html).not.toContain(escaped(t('reveal.blank')));
		expect(html).not.toContain('<button');
	});
});

describe('a phrase’s step', () => {
	const phrase: DoodleStep = {
		kind: 'text',
		by: null,
		filled: false,
		text: 'a dog flying a kite',
		link: null,
	};
	const drawPhrase = (deck: boolean): string =>
		render(StepCard, {
			props: {
				step: phrase,
				index: 0,
				play,
				live: true,
				replay: null,
				lit: undefined,
				rescued: null,
				like: NO_LIKE,
				deck,
			},
		}).body.replace(/<!--.*?-->/g, '');

	it('says the deck’s phrase of a Zapping’s round is the phrase, with no face, as nobody wrote it', () => {
		const html = drawPhrase(true);
		expect(html).toContain(t('reveal.phrase'));
		expect(html).toContain('a dog flying a kite');
		expect(html).not.toContain(t('reveal.wrote', { name: t('reveal.game') }));
		expect(html).not.toContain('<svg');
	});

	it('says the game wrote a phrase nobody’s in the game’s own play, as for one who left', () => {
		const html = drawPhrase(false);
		expect(html).toContain(t('reveal.wrote', { name: t('reveal.game') }));
		expect(html).not.toContain(`>${t('reveal.phrase')}<`);
	});
});
