// Tutti Frutti drawn to HTML for someone in the room's audience, whose seat fills a sheet in each
// round it plays, in English and Spanish, as the production client draws it: no category of its
// own before round 1, a sheet of its own to write, which the device keeps for its round, with what
// plays of it at its foot in place of STOP!, no objections and no "Ready" in the review, and at the
// round's result, the seat's own round. In a round the seat doesn't play, they watch it. The header's
// chip reads "Points" until the seat scores, and its total from then on.
import {
	ICONS as KIT_ICONS,
	type GameMemory,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	AUDIENCE_VIEWS,
	audienceSnapshotOf,
	CARO,
	contextOf,
	INPUT_OPENS_AT,
	kit,
	translatorOf,
	VIEWS,
} from './fixtures';
import Game from './Game.svelte';
import { keptSheets } from './keptSheet';
import AudienceHelp from './parts/AudienceHelp.svelte';
import { yourRoundOf } from './result';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, its device keeping what `memory` does, without Svelte's hydration markers. */
const draw = (
	room: GameSnapshot,
	texts: GameTranslate<typeof en> = t,
	memory?: GameMemory,
): string =>
	render(Game, {
		props: { context: contextOf(room, texts, undefined, memory) },
	}).body.replace(/<!--.*?-->/g, '');

/** A memory that keeps what it's given, as a device's storage. */
function memoryOf(): GameMemory {
	const held = new Map<string, string>();
	return { get: (key) => held.get(key), set: (key, value) => void held.set(key, value) };
}

/** Whether each field of the sheet can be typed in. */
const fieldsOf = (html: string): { readonly locked: boolean }[] =>
	[...html.matchAll(/<input[^>]*>/g)].map(([input]) => ({ locked: / disabled/.test(input) }));

/**
 * How many answers count for the letter, by their check: a field's text goes in as the page runs,
 * which a drawing to HTML doesn't, but its check shows what it holds.
 */
const checksIn = (html: string): number => html.split(KIT_ICONS.checkCircle.d).length - 1;

/** The view of round 2 where the seat doesn't play it, as one that started with nobody in the audience. */
const unplayed = (phase: keyof typeof VIEWS): object => ({ ...VIEWS[phase], audience: false });

describe('what someone in the audience reads of the room', () => {
	it('plays the rounds the view says the seat plays, as its seat', () => {
		for (const phase of ['writing', 'closing', 'review', 'round_result'] as const) {
			const screen = screenOf(audienceSnapshotOf(phase));
			expect(screen.watching, phase).toBe(false);
			expect(screen.inAudience, phase).toBe(true);
			expect(screen.you, phase).toBe(AUDIENCE_SEAT);
			expect(screen.answers, phase).toBeNull();
		}
	});

	it('watches a round the seat doesn’t play, and the players’ categories', () => {
		expect(screenOf(audienceSnapshotOf('writing', { view: unplayed('writing') })).watching).toBe(
			true,
		);
		expect(screenOf(audienceSnapshotOf('category_write')).watching).toBe(true);
	});
});

describe('before round 1, to someone in the audience', () => {
	it('says the audience writes no category, with no field, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(audienceSnapshotOf('category_write'), texts);
			expect(html, language).toContain(texts('category.help'));
			expect(html, language).toMatch(/<p class="wait[^"]*">/);
			expect(html, language).toContain(texts('audience.noCategory'));
			expect(html, language).not.toContain('<input');
			expect(html, language).not.toMatch(new RegExp(`<button[^>]*>\\s*${texts('category.send')}`));
			expect(html, language).not.toContain(texts('watching'));
		}
	});
});

describe('the writing, to someone in the audience', () => {
	it('gives them a sheet of their own to write, as a player’s, never as one who watches', () => {
		const html = draw(audienceSnapshotOf('writing'));
		const fields = fieldsOf(html);
		expect(fields).toHaveLength(5);
		expect(fields.every(({ locked }) => !locked)).toBe(true);
		expect(checksIn(html)).toBe(0);
		expect(html).not.toContain(t('watching'));
	});

	it('brings back the sheet the device kept of the round, as after a reload', () => {
		const memory = memoryOf();
		keptSheets(memory).keep(
			{ round: 2, inputOpensAt: INPUT_OPENS_AT },
			{ animal: 'Moose', color: 'Mauve' },
		);
		// Both answers start with the round's M.
		expect(checksIn(draw(audienceSnapshotOf('writing'), t, memory))).toBe(2);
		// Locked as the writing closes, with it in.
		const closing = draw(audienceSnapshotOf('closing'), t, memory);
		expect(checksIn(closing)).toBe(2);
		expect(fieldsOf(closing).every(({ locked }) => locked)).toBe(true);
	});

	it('brings back nothing kept of another round', () => {
		const memory = memoryOf();
		keptSheets(memory).keep(
			{ round: 1, inputOpensAt: INPUT_OPENS_AT - 90_000 },
			{ animal: 'Moose' },
		);
		expect(checksIn(draw(audienceSnapshotOf('writing'), t, memory))).toBe(0);
	});

	it('says what plays of the sheet at its foot, in place of STOP!, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = render(AudienceHelp, {
				props: { text: texts('audience.help'), note: emptyNote },
			}).body;
			expect(html, language).toContain(`>${texts('audience.help')}</p>`);
			expect(html, language).not.toContain(texts('writing.basta'));
		}
	});

	it('tells them they watch a round the seat doesn’t play, with no sheet', () => {
		const html = draw(audienceSnapshotOf('writing', { view: unplayed('writing') }));
		expect(html).toContain(t('watching'));
		expect(html).not.toContain('<input');
	});

	it('plays alike as a round of the Zapping', () => {
		const html = draw({ ...audienceSnapshotOf('writing'), asRound: true });
		expect(fieldsOf(html)).toHaveLength(5);
		expect(html).not.toContain(t('watching'));
	});
});

describe('the review, to someone in the audience', () => {
	it('says the audience doesn’t object, with no "Ready", in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(audienceSnapshotOf('review'), texts);
			expect(html, language).toContain(texts('audience.noObjection'));
			expect(html, language).not.toContain(texts('review.tap'));
			expect(html, language).not.toContain('class="ready');
		}
	});

	it('lets them object to nothing', () => {
		const html = draw(audienceSnapshotOf('review'));
		expect(html).not.toContain('aria-pressed');
		expect(html).not.toMatch(/<button[^>]*class="card/);
	});

	it('says which answer is the seat’s, with its crowd', () => {
		const html = draw(audienceSnapshotOf('review'));
		expect(html).toContain(`${t('review.yourAnswer')} · ${kit('scoreboard.audience')}`);
		expect(html).toContain('class="crowd');
	});

	it('shows no wait line in a round the seat doesn’t play', () => {
		const html = draw(audienceSnapshotOf('review', { view: unplayed('review') }));
		expect(html).not.toContain(t('audience.noObjection'));
		expect(html).not.toContain('class="ready');
	});
});

describe('the round’s result, to someone in the audience', () => {
	it('names the seat’s round where a player reads their own, with no "Ready", in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(audienceSnapshotOf('round_result'), texts);
			expect(html, language).toContain(`>${texts('audience.round')}</span>`);
			expect(html, language).not.toContain(`>${texts('result.yours')}</span>`);
			expect(html, language).not.toContain('class="ready');
		}
	});

	it('lists the seat’s answers in it, each with what it scored', () => {
		const view = AUDIENCE_VIEWS.round_result as typeof AUDIENCE_VIEWS.round_result & {
			readonly review: Parameters<typeof yourRoundOf>[0];
			readonly result: Parameters<typeof yourRoundOf>[1];
		};
		const answers = yourRoundOf(view.review, view.result, AUDIENCE_SEAT);
		expect(answers.map(({ text, points }) => [text, points])).toEqual([
			['Mouse', 5],
			['Mauve', 10],
		]);
	});

	it('ranks the seat with its crowd', () => {
		const html = draw(audienceSnapshotOf('round_result'));
		expect(html.slice(html.indexOf('class="ranked'))).toContain('class="crowd');
	});

	it('shows no round of theirs where the seat didn’t play', () => {
		const html = draw(audienceSnapshotOf('round_result', { view: unplayed('round_result') }));
		expect(html).not.toContain(t('audience.round'));
		expect(html).not.toContain('class="ready');
	});
});

describe('a member', () => {
	it('sees the seat’s answer with its crowd in the review', () => {
		const html = render(Game, {
			props: {
				context: contextOf({ ...audienceSnapshotOf('review'), you: CARO, inAudience: false }, t),
			},
		}).body;
		expect(html).toContain('class="crowd');
		expect(html).toContain(kit('scoreboard.audience'));
	});
});

describe('the audience’s texts', () => {
	const params = (text: string): string[] =>
		[...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name ?? '').sort();

	it('have the same keys and parameters in both languages, none empty', () => {
		const keys = Object.keys(en).filter((key) => key.startsWith('audience.'));
		expect(keys.sort()).toEqual([
			'audience.help',
			'audience.noCategory',
			'audience.noObjection',
			'audience.round',
		]);
		for (const key of keys) {
			const english = en[key as keyof typeof en];
			const spanish = es[key as keyof typeof en];
			expect(english.trim(), key).not.toBe('');
			expect(spanish.trim(), key).not.toBe('');
			expect(params(spanish), key).toEqual(params(english));
		}
	});
});

/** No note from the room, for a foot drawn alone. */
const emptyNote = createRawSnippet(() => ({ render: () => '<span></span>' }));

describe('the header’s points chip, in the audience', () => {
	/** What the chip reads. */
	const chipOf = (html: string): string =>
		(/<span class="label[^"]*">([\s\S]*?)<\/span>\s*<\/button>/.exec(html)?.[1] ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();

	it('reads “Points” until the seat scores, rather than none', () => {
		expect(chipOf(draw(audienceSnapshotOf('writing')))).toBe(kit('kit.scores'));
		const none = { ...AUDIENCE_VIEWS.writing, scores: { [CARO]: 10, [AUDIENCE_SEAT]: 0 } };
		expect(chipOf(draw(audienceSnapshotOf('writing', { view: none })))).toBe(kit('kit.scores'));
	});

	it('reads the seat’s total once it has scored, in a round it sits out too', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(chipOf(draw(audienceSnapshotOf('round_result'), texts)), language).toBe(
				texts('points', { count: 15 }),
			);
			const out = { ...unplayed('writing'), scores: { [CARO]: 15, [AUDIENCE_SEAT]: 15 } };
			expect(chipOf(draw(audienceSnapshotOf('writing', { view: out }), texts)), language).toBe(
				texts('points', { count: 15 }),
			);
		}
	});
});
