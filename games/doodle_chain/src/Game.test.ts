// The game's screen drawn to HTML in every phase, in English and Spanish: the phase's title, the
// turn or album, the turn's timer, the rules and the host's end of the game, over the phase's body;
// each turn's work for the player; the line for one who watches and for the audience; streamer
// mode's secret card; the reveal's report and hiding of a drawing, and one hidden; and what a phase
// this version can't draw says.
import { AUDIENCE_SEAT, DOODLE_CHAIN_PHASES, type DoodleChainPhase } from '@partydita/protocol';
import type { GameSnapshot, KitKey } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	contextOf,
	HIDDEN_REVEAL,
	kit,
	NOW,
	PRIVATE,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZAPPING_DESCRIBED,
	ZAPPING_VIEWS,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) };
const t = LANGUAGES.en;

/** The screen's HTML in `language`, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: keyof typeof LANGUAGES = 'en'): string =>
	render(Game, { props: { context: contextOf(room, LANGUAGES[language]) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** Beto's own view in each phase. */
const OWN: { readonly [Phase in DoodleChainPhase]: unknown } = {
	write: PRIVATE.write,
	draw: PRIVATE.draw,
	describe: PRIVATE.describe,
	reveal: PRIVATE.likes,
	game_over: PRIVATE.likes,
};

/** Beto's screen in `phase`, with his own view of it. */
const at = (phase: DoodleChainPhase, extra: Parameters<typeof snapshotOf>[1] = {}): GameSnapshot =>
	snapshotOf(phase, { own: OWN[phase], ...extra });

const escaped = (text: string): string =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The timer's words for `seconds` left. */
const timer = (seconds: number): string => `aria-label="${kit('kit.secondsLeft', { seconds })}"`;

describe('Game', () => {
	it('titles every phase in each language', () => {
		for (const [language, translate] of Object.entries(LANGUAGES)) {
			for (const phase of DOODLE_CHAIN_PHASES) {
				const html = draw(at(phase), language as keyof typeof LANGUAGES);
				expect(html, `${language} ${phase}`).toContain(escaped(translate(`phase.${phase}`)));
			}
		}
	});

	it('says which turn of how many, and which album', () => {
		expect(draw(at('write'))).toContain(t('count.turn', { n: 1, total: 4 }));
		expect(draw(at('describe'))).toContain(t('count.turn', { n: 3, total: 4 }));
		expect(draw(at('reveal'))).toContain(t('count.album', { n: 2, total: 4 }));
	});

	it('counts a turn down to its clock, which comes forward as most deliver', () => {
		expect(draw(at('write'))).toContain(timer(20));
		const hurried = at('draw', { view: { ...VIEWS.draw, endsAt: NOW + 12_000 } });
		expect(draw(hurried)).toContain(timer(12));
	});

	it('offers the rules to everyone and the end of the game to the host', () => {
		expect(draw(at('draw'))).toContain(kit('kit.rules'));
		expect(draw(at('draw'))).not.toContain(kit('kit.endGame'));
		expect(draw(at('draw', { you: ANA, own: PRIVATE.draw }))).toContain(kit('kit.endGame'));
	});

	it('gives the writing its field, its idea and another phrase with how many are left', () => {
		const html = draw(at('write'));
		expect(html).toContain(escaped(t('write.help')));
		expect(html).toContain('a dog flying a kite');
		expect(html).toContain(t('write.another', { count: 3 }));
		expect(html).toMatch(new RegExp(`>\\s*${t('turn.done')}<`));
		expect(html).toContain(t('turn.progress', { ready: 1, total: 4 }));
	});

	it('gives the drawing its phrase, the pad and its tools', () => {
		const html = draw(at('draw'));
		expect(html).toContain('a cat riding a bicycle');
		expect(html).toContain(kit('kit.drawPad'));
		expect(html).toContain(kit('kit.drawUndo'));
	});

	it('offers the bucket beside the eraser, the pen picked at first', () => {
		const html = draw(at('draw'));
		const button = (name: KitKey): string =>
			html.match(new RegExp(`<button[^>]*aria-label="${kit(name)}"[^>]*>`))?.[0] ?? '';
		expect(button('kit.drawEraser')).toContain('aria-pressed="false"');
		expect(button('kit.drawFill')).toContain('aria-pressed="false"');
		expect(html.indexOf(kit('kit.drawFill'))).toBeGreaterThan(html.indexOf(kit('kit.drawEraser')));
	});

	it('says the turn hurries once more than half are done', () => {
		expect(draw(at('write'))).not.toContain(escaped(t('turn.hurry')));
		expect(
			draw(at('draw', { view: { ...VIEWS.draw, delivered: ['p-caro', 'p-dani', ANA] } })),
		).toContain(escaped(t('turn.hurry')));
	});

	it('keeps the phrase to draw in the secret card alone in streamer mode', () => {
		const html = draw(at('draw', { streamerMode: true }));
		expect(html).toContain(escaped(t('draw.inCard')));
		// The card draws its secret only once it's turned face up, on the device.
		expect(html).not.toContain('a cat riding a bicycle');
	});

	it('brings the drawing to describe, and its field', () => {
		const html = draw(at('describe'));
		expect(html).toContain(escaped(t('describe.help')));
		expect(html).toContain(t('describe.loading'));
	});

	it('shows one who watches and the audience who’s done, never a field', () => {
		const watching = draw(at('write', { watching: true, own: PRIVATE.spectator }));
		expect(watching).toContain(escaped(t('watching')));
		expect(watching).not.toContain(escaped(t('write.help')));
		const audience = draw(at('draw', { you: AUDIENCE_SEAT, inAudience: true, own: null }));
		expect(audience).toContain(escaped(t('audience.turn')));
		expect(audience).not.toContain(kit('kit.drawPad'));
	});

	it('reveals the album on screen step by step, with its words lit and the host’s "Next"', () => {
		const html = draw(at('reveal', { you: ANA }));
		expect(html).toContain(escaped(t('reveal.whose', { name: 'Beto' })));
		expect(html).toContain('a dog flying a kite');
		expect(html).toContain(escaped(t('reveal.drew', { name: 'Caro' })));
		// Its third step, Dani's, hasn't come yet.
		expect(html).not.toContain('a sunny day at the park');
		const next = new RegExp(`>\\s*${t('reveal.next')}<`);
		// In the foot, in sight however long the album is over it.
		expect(html.slice(html.indexOf('class="foot'))).toMatch(next);
		expect(html.slice(0, html.indexOf('class="foot'))).not.toMatch(next);
		expect(draw(at('reveal'))).not.toMatch(next);
	});

	it('offers a "me encanta" for another person’s step, never the player’s own', () => {
		// Beto's own album: his phrase takes none from him, Caro's drawing does.
		const html = draw(at('reveal'));
		expect(html.match(/aria-pressed=/g)).toHaveLength(1);
		expect(html).toContain(
			escaped(t('reveal.likeOf', { step: t('reveal.drew', { name: 'Caro' }) })),
		);
	});

	it('offers a member the report of another person’s drawing, and the host its hiding', () => {
		const caro = t('reveal.drew', { name: 'Caro' });
		const report = escaped(t('reveal.reportOf', { step: caro }));
		const hide = escaped(t('reveal.hideOf', { step: caro }));
		// Beto plays, and Ana hosts: each asks first.
		const beto = draw(at('reveal'));
		expect(beto).toContain(report);
		expect(beto).not.toContain(hide);
		expect(beto.match(/aria-haspopup="dialog"/g)).toHaveLength(2);
		const ana = draw(at('reveal', { you: ANA }));
		expect(ana).toContain(report);
		expect(ana).toContain(hide);
		// One who watches reports too, never the audience.
		expect(draw(at('reveal', { watching: true, own: PRIVATE.spectator }))).toContain(report);
		const audience = draw(at('reveal', { you: AUDIENCE_SEAT, inAudience: true, own: null }));
		expect(audience).not.toContain(report);
		expect(audience).not.toContain(hide);
	});

	it('shows a drawing the host hid as such, under who drew it, with nothing to press', () => {
		const html = draw(at('reveal', { you: ANA, view: HIDDEN_REVEAL }));
		const caro = t('reveal.drew', { name: 'Caro' });
		expect(html).toContain(escaped(t('reveal.hidden')));
		expect(html).toContain(escaped(caro));
		expect(html).not.toContain(escaped(t('reveal.drawing', { name: 'Caro' })));
		expect(html).not.toContain(escaped(t('reveal.likeOf', { step: caro })));
		expect(html).not.toContain(escaped(t('reveal.reportOf', { step: caro })));
		expect(html).not.toContain(escaped(t('reveal.hideOf', { step: caro })));
	});

	it('plays a Zapping’s round’s three turns as the game’s own, writing first with its idea', () => {
		const writing = draw(at('write', { view: ZAPPING_VIEWS.write, asRound: true }));
		expect(writing).toContain(t('count.turn', { n: 1, total: 3 }));
		expect(writing).toContain(PRIVATE.write.idea);
		expect(writing).toContain(timer(15));
		const drawing = draw(at('draw', { view: ZAPPING_VIEWS.draw, asRound: true }));
		expect(drawing).toContain(t('count.turn', { n: 2, total: 3 }));
		expect(drawing).toContain('a cat riding a bicycle');
		expect(drawing).toContain(kit('kit.drawPad'));
		expect(drawing).toContain(timer(30));
		const describing = draw(at('describe', { view: ZAPPING_VIEWS.describe, asRound: true }));
		expect(describing).toContain(t('count.turn', { n: 3, total: 3 }));
		expect(describing).toContain(escaped(t('describe.help')));
		expect(describing).toContain(timer(15));
	});

	it('shows a Zapping’s card: the phrase, by who wrote it, over the drawing, then the description', () => {
		const card = draw(at('reveal', { view: ZAPPING_VIEWS.reveal, asRound: true }));
		expect(card).toContain(escaped(t('zapping.reveal')));
		expect(card).toContain(t('count.drawing', { n: 2, total: 4 }));
		expect(card).toContain(escaped(t('reveal.wrote', { name: 'Beto' })));
		expect(card).toContain('a dog flying a kite');
		expect(card).toContain(escaped(t('reveal.drew', { name: 'Caro' })));
		// The phrase says who wrote it: no album's owner over the card.
		expect(card).not.toContain(escaped(t('reveal.whose', { name: 'Beto' })));
		// The description comes 3 s in.
		expect(card).not.toContain('a dog with a kite');
		const described = draw(at('reveal', { view: ZAPPING_DESCRIBED, asRound: true }));
		expect(described).toContain(escaped(t('reveal.saw', { name: 'Dani' })));
		expect(described).toContain(
			escaped(t('reveal.rescued', { points: 2, drew: 'Caro', saw: 'Dani' })),
		);
		// "dog" and "kite" in the phrase and in the description.
		expect(described.match(/<mark/g)).toHaveLength(4);
	});

	it('takes a “me encanta” on a card’s phrase and drawing from its start, and a report and the host’s hiding on its drawing', () => {
		const caro = t('reveal.drew', { name: 'Caro' });
		const beto = t('reveal.wrote', { name: 'Beto' });
		const card = draw(at('reveal', { you: ANA, view: ZAPPING_VIEWS.reveal, asRound: true }));
		expect(card.match(/aria-pressed=/g)).toHaveLength(2);
		expect(card).toContain(escaped(t('reveal.likeOf', { step: beto })));
		expect(card).toContain(escaped(t('reveal.likeOf', { step: caro })));
		expect(card).toContain(escaped(t('reveal.reportOf', { step: caro })));
		expect(card).toContain(escaped(t('reveal.hideOf', { step: caro })));
		expect(card).not.toContain(escaped(t('reveal.reportOf', { step: beto })));
		// Beto's own phrase isn't his to like; the description takes one once it shows.
		const described = draw(at('reveal', { view: ZAPPING_DESCRIBED, asRound: true }));
		expect(described.match(/aria-pressed=/g)).toHaveLength(2);
		expect(described).toContain(
			escaped(t('reveal.likeOf', { step: t('reveal.saw', { name: 'Dani' }) })),
		);
	});

	it('says one with no seat in a Zapping’s round only that they watch, as the table does', () => {
		const watching = draw(
			at('draw', {
				view: ZAPPING_VIEWS.draw,
				asRound: true,
				watching: true,
				own: PRIVATE.spectator,
			}),
		);
		expect(watching).toContain(kit('table.watching'));
		expect(watching).not.toContain(escaped(t('watching')));
	});

	it('ends on the podium, with who won', () => {
		const html = draw(at('game_over'));
		expect(html).toContain(t('over.win', { names: 'Ana, Beto and Caro' }));
	});

	it('says a phase this version can’t draw', () => {
		expect(draw(snapshotOf('a_newer_phase'))).toContain(escaped(t('unknown')));
	});
});
