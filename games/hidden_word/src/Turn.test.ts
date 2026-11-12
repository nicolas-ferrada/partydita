// A turn drawn to HTML, as the production client draws it, in English and Spanish: the board, the
// balloon and its mistakes, the last move, the words already risked, what the player can do, and
// the keys at the foot, which only the player whose turn it is can press, every other key off but
// still reachable.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { HIDDEN_WORD_POINTS } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { CARO, contextOf, DANI, snapshotOf, translatorOf, VIEWS, ZOE } from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Each key, by its letter, and whether it can be pressed now. */
function keysOf(html: string): Map<string, { readonly on: boolean; readonly look: string }> {
	const keys = [...html.matchAll(/<button[^>]*class="key ([a-z]+)[^"]*"[^>]*>/g)];
	return new Map(
		keys.flatMap(([button, look]) => {
			const letter = /data-letter="([^"]+)"/.exec(button)?.[1];
			if (letter === undefined) return [];
			const off = /aria-disabled="true"/.test(button);
			return [[letter, { on: !off, look: look ?? '' }]];
		}),
	);
}

/** The board's tiles, each by what it shows: "_" hidden, "*" with a letter typed. */
function tilesOf(html: string): string {
	return [...html.matchAll(/<span class="cell tile (hidden|shown|typed)[^"]*">([\s\S]*?)<\/span>/g)]
		.map(([, kind, inside]) =>
			kind === 'hidden' ? '_' : (inside ?? '').replace(/<[^>]+>/g, '').trim(),
		)
		.join('');
}

describe('a turn', () => {
	it('draws the board, its hidden tiles empty and its uncovered letters as the server shows them', () => {
		expect(tilesOf(draw(snapshotOf('turn')))).toBe('_O_AR_EAR');
		const accented = { ...VIEWS.turn, board: ['A', null, 'O', ' ', 'N', 'U', 'E', 'V', null] };
		expect(tilesOf(draw(snapshotOf('turn', { view: accented })))).toBe('A_ONUEV_');
	});

	it('says how many mistakes the balloon holds, of how many that pop it, in each language', () => {
		expect(draw(snapshotOf('turn'))).toContain(t('balloon', { misses: 1, max: 9 }));
		expect(draw(snapshotOf('turn'), translatorOf(es))).toContain('1 de 9 errores');
		expect(draw(snapshotOf('turn'))).toContain('class="balloon');
	});

	it('draws a dot for each mistake the balloon takes, those made filled, for the eye alone', () => {
		const dots = (html: string) =>
			/<span class="dots[^"]*" aria-hidden="true">([\s\S]*?)<\/span>\s*<\/div>/.exec(html)?.[1] ??
			'';
		const html = draw(snapshotOf('turn'));
		expect(dots(html).match(/class="dot[\s"]/g)).toHaveLength(9);
		expect(dots(html).match(/class="dot made[\s"]/g)).toHaveLength(1);
		const view = { ...VIEWS.turn, misses: 4, maxMisses: 6 };
		const more = draw(snapshotOf('turn', { view }));
		expect(dots(more).match(/class="dot[\s"]/g)).toHaveLength(6);
		expect(dots(more).match(/class="dot made[\s"]/g)).toHaveLength(4);
	});

	it('says the last move, a mistake in quieter words and a letter that’s there in the found mint', () => {
		const missed = draw(snapshotOf('turn'));
		expect(missed).toMatch(/class="last missed[^"]*">Caro asked for X: not there<\/p>/);
		const hit = { ...VIEWS.turn, last: { kind: 'letter', by: CARO, letter: 'o', hits: 2 } };
		expect(draw(snapshotOf('turn', { view: hit }))).toMatch(
			/class="last [^"]*">Caro asked for O: there are 2!<\/p>/,
		);
		expect(draw(snapshotOf('turn', { view: hit }), translatorOf(es))).toContain(
			'Caro pidió la O: ¡hay 2!',
		);
	});

	it('lists the words already risked, each in its language’s quotes', () => {
		const view = {
			...VIEWS.turn,
			wrongWords: [
				{ by: CARO, text: 'POLAR STAR' },
				{ by: DANI, text: 'SOLAR BEAR' },
			],
		};
		expect(draw(snapshotOf('turn', { view }))).toContain(
			'Already said: “POLAR STAR”, “SOLAR BEAR”',
		);
		expect(draw(snapshotOf('turn', { view }), translatorOf(es))).toContain(
			'Ya dijeron: «POLAR STAR», «SOLAR BEAR»',
		);
	});

	it('tells the player whose turn it is how each move scores, from the protocol’s points', () => {
		const mine = draw(snapshotOf('turn', { you: DANI }));
		expect(mine).toContain(t('turn.help', HIDDEN_WORD_POINTS));
		expect(mine).toContain(t('guess.open'));
		const theirs = draw(snapshotOf('turn'));
		expect(theirs).not.toContain(t('turn.help', HIDDEN_WORD_POINTS));
		expect(theirs).not.toContain(t('guess.open'));
	});

	it('tells one who watches that they play from the next word', () => {
		expect(draw(snapshotOf('turn', { you: ZOE }))).toContain(t('watching'));
		expect(draw(snapshotOf('turn'))).not.toContain(t('watching'));
	});
});

describe('the keys', () => {
	it('are a phone’s QWERTY in the view’s alphabet, Ñ in Spanish, shown to everyone', () => {
		const english = keysOf(draw(snapshotOf('turn')));
		expect(english.size).toBe(26);
		expect(english.has('ñ')).toBe(false);
		const spanish = { ...VIEWS.turn, alphabet: 'abcdefghijklmnñopqrstuvwxyz' };
		const keys = keysOf(draw(snapshotOf('turn', { view: spanish })));
		expect(keys.size).toBe(27);
		expect(keys.has('ñ')).toBe(true);
		expect(draw(snapshotOf('turn', { view: spanish }))).toContain('>Ñ</button>');
	});

	it('mark the letters asked, in the word or not', () => {
		const keys = keysOf(draw(snapshotOf('turn', { you: DANI })));
		expect(keys.get('a')?.look).toBe('hit');
		expect(keys.get('x')?.look).toBe('miss');
		expect(keys.get('q')?.look).toBe('free');
	});

	it('let only the player whose turn it is press a letter not asked yet', () => {
		const mine = keysOf(draw(snapshotOf('turn', { you: DANI })));
		expect(mine.get('q')?.on).toBe(true);
		// Asked already: off, but still a button that keeps the focus.
		expect(mine.get('a')?.on).toBe(false);
		expect(mine.get('x')?.on).toBe(false);
		for (const room of [snapshotOf('turn'), snapshotOf('turn', { you: ZOE })]) {
			expect([...keysOf(draw(room)).values()].every((key) => !key.on)).toBe(true);
		}
	});

	it('wait while the room opens again', () => {
		const keys = keysOf(draw(snapshotOf('turn', { you: DANI, live: false })));
		expect([...keys.values()].every((key) => !key.on)).toBe(true);
	});

	it('fade as what can’t be used on anyone else’s turn and while the room opens again', () => {
		const faded = (room: GameSnapshot) => /<div class="grid off[\s"]/.test(draw(room));
		expect(faded(snapshotOf('turn', { you: DANI }))).toBe(false);
		expect(faded(snapshotOf('turn'))).toBe(true);
		expect(faded(snapshotOf('turn', { you: ZOE }))).toBe(true);
		expect(faded(snapshotOf('turn', { you: DANI, live: false }))).toBe(true);
	});

	it('stay off the page outside the turns', () => {
		for (const phase of ['word_result', 'game_over'] as const) {
			expect(keysOf(draw(snapshotOf(phase))).size, phase).toBe(0);
		}
	});

	it('are never disabled, so that the keyboard and a gamepad keep their place', () => {
		expect(draw(snapshotOf('turn'))).not.toMatch(/<button[^>]*class="key[^>]*disabled=""/);
	});
});

describe('a refusal', () => {
	it('shakes as it says why', () => {
		const html = draw(snapshotOf('turn', { you: DANI }));
		expect(html).toMatch(
			/<div class="shake[^"]*"[^>]*><div class="said"><div class="note[^"]*" role="alert">/,
		);
	});
});
