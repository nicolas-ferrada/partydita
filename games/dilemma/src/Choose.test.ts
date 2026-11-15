// The pick drawn to HTML, as the production client draws it, in English and Spanish: the question,
// how a match scores or that the pick can change, the two halves with the disc between them, the
// player's pick ringed with "Your pick" and the other side faded, the compact halves, and who has
// picked, counted as who's ready is; and one who watches, over halves they can't press.
import {
	namesOf,
	placeFocus,
	type GameSeat,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import { DILEMMA_POINTS, type DilemmaPhaseViews, type DilemmaSide } from '@partydita/protocol';
import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
	contextOf,
	DANI,
	kit,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import type { DuelLayout } from './layout';
import Option from './parts/Option.svelte';
import Choose from './phases/Choose.svelte';
import { pickKeys, pickOf, shownPick } from './pick';
import type { Play } from './play';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

const t = translatorOf(en);

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

const TALL: DuelLayout = { sideBySide: false, low: false, tight: false };

/**
 * The pick alone, as the game draws it in a place laid out as `layout`, with `voted` kept as the
 * vote of someone in the audience.
 */
function drawChoose(
	room: GameSnapshot,
	layout: DuelLayout,
	voted: DilemmaSide | null = null,
): string {
	const screen = screenOf(room);
	const play: Play = {
		t,
		kit,
		clock: { now: () => 0 },
		you: screen.you,
		seatOf: (id) => screen.seats.get(id),
		...namesOf(kit, () => screen),
		send: () => {},
		vote: () => {},
		votedOn: () => voted,
		claimBack: () => () => {},
	};
	const view = screen.game?.view as DilemmaPhaseViews['choose'];
	return render(Choose, {
		props: {
			view,
			play,
			screen,
			layout,
			said: undefined,
			heard: room.private,
			focus: placeFocus('data-half'),
		},
	}).body.replace(/<!--.*?-->/g, '');
}

/** Each half, by its side: whether it's a button, how it looks, and what a screen reader hears. */
function halvesOf(html: string) {
	return [...html.matchAll(/<(button|div)([^>]*class="half [^"]*"[^>]*)>/g)].map(
		([, tag, attributes = '']) => ({
			button: tag === 'button',
			look: /class="half ([a-z]+)/.exec(attributes)?.[1],
			pressed: /aria-pressed="([a-z]+)"/.exec(attributes)?.[1],
			off: /aria-disabled="true"/.test(attributes),
			side: /data-half="(\d)"/.exec(attributes)?.[1],
			label: /aria-label="([^"]*)"/.exec(attributes)?.[1],
			second: /\bsecond\b/.test(/class="([^"]*)"/.exec(attributes)?.[1] ?? ''),
		}),
	);
}

/**
 * Who-has-picked's words, in the table's row, and how many faces a phone shows of it: those marked
 * as done.
 */
function pickedOf(html: string): { words: string; faces: number } | null {
	const row = /<div class="picked[^"]*"><div class="table[^"]*">([\s\S]*?)<\/div>\s*<\/div>/.exec(
		html,
	)?.[1];
	if (row === undefined) return null;
	return {
		words: /<span class="words[^"]*">([^<]*)<\/span>/.exec(row)?.[1] ?? '',
		faces: [...row.matchAll(/<li class="chip[^"]*\bdone\b/g)].length,
	};
}

const away = (id: string): GameSeat[] =>
	SEATS.map((seat) => (seat.id === id ? { ...seat, away: true } : seat));

afterEach(() => {
	vi.restoreAllMocks();
});

describe('the pick', () => {
	it('asks the question, says how a match scores and draws the two halves, sky over pink, with the disc', () => {
		for (const [texts, words] of [
			[t, en],
			[translatorOf(es), es],
		] as const) {
			const html = draw(snapshotOf('choose'), texts);
			expect(html).toContain(`>${words.question}</h2>`);
			expect(html).toContain(texts('choose.score', { points: DILEMMA_POINTS.match }));
			expect(html).toMatch(
				new RegExp(`<span class="or[^"]*"[^>]*aria-hidden="true"[^>]*>${words.or}</span>`),
			);
			const halves = halvesOf(html);
			expect(halves.map(({ side, second }) => [side, second])).toEqual([
				['0', false],
				['1', true],
			]);
			expect(html.indexOf('Pizza forever')).toBeLessThan(html.indexOf('Tacos forever'));
		}
		expect(draw(snapshotOf('choose'))).toContain('Score 1 for everyone who picks the same as you');
		expect(draw(snapshotOf('choose'), translatorOf(es))).toContain(
			'Sumas 1 por cada uno que elija lo mismo que tú',
		);
	});

	it('draws both halves open, each a button named by its letter and words, before the player picks', () => {
		expect(halvesOf(draw(snapshotOf('choose')))).toEqual([
			expect.objectContaining({
				button: true,
				look: 'open',
				pressed: 'false',
				off: false,
				label: kit('kit.option', { letter: 'A', text: 'Pizza forever' }),
			}),
			expect.objectContaining({
				button: true,
				look: 'open',
				pressed: 'false',
				off: false,
				label: kit('kit.option', { letter: 'B', text: 'Tacos forever' }),
			}),
		]);
	});

	it('shows the pick the server holds as the player’s, ringed with “Your pick”, the other side open', () => {
		const own = { index: 3, role: 'player', choice: 1 };
		for (const [texts, words] of [
			[t, en],
			[translatorOf(es), es],
		] as const) {
			const html = draw(snapshotOf('choose', { own }), texts);
			const [first, second] = halvesOf(html);
			expect(first).toMatchObject({ look: 'open', pressed: 'false' });
			expect(second).toMatchObject({ look: 'mine', pressed: 'true' });
			expect(html.match(/<span class="ring selected/g)).toHaveLength(1);
			expect(second?.label).toBe(
				`${kit('kit.option', { letter: 'B', text: 'Tacos forever' })}. ${words['choose.yourPick']}`,
			);
			expect(html).toMatch(
				new RegExp(`<span class="badge[^"]*">[\\s\\S]*?${words['choose.yourPick']}`),
			);
			expect(html).toContain(texts('choose.change'));
			expect(html).not.toContain(texts('choose.score', { points: DILEMMA_POINTS.match }));
		}
	});

	it('shows no pick from the player’s own view of the last dilemma', () => {
		const own = { index: 2, role: 'player', choice: 1 };
		const html = draw(snapshotOf('choose', { own }));
		expect(halvesOf(html).map(({ look }) => look)).toEqual(['open', 'open']);
		expect(html).not.toContain('class="badge');
	});

	it('keeps the halves waiting while the room opens again', () => {
		const halves = halvesOf(draw(snapshotOf('choose', { live: false })));
		expect(halves.map(({ button, off }) => [button, off])).toEqual([
			[true, true],
			[true, true],
		]);
	});

	it('gives one who watches faded halves they can’t press, and no word on how a match scores', () => {
		for (const watcher of [
			snapshotOf('choose', { you: ZOE }),
			snapshotOf('choose', { own: { index: 3, role: 'spectator' } }),
			snapshotOf('choose', { watching: true }),
		]) {
			const html = draw(watcher);
			const halves = halvesOf(html);
			expect(halves).toHaveLength(2);
			for (const half of halves) {
				expect(half).toMatchObject({ button: false, look: 'off' });
				expect(half.side).toBeUndefined();
			}
			expect(html).not.toMatch(/<button[^>]*class="half/);
			expect(html).not.toContain(t('choose.score', { points: DILEMMA_POINTS.match }));
			expect(html).not.toContain(t('choose.change'));
			expect(html).toContain(t('watching'));
		}
	});

	it('says who has picked, with their faces, in each language', () => {
		expect(pickedOf(draw(snapshotOf('choose')))).toEqual({ words: 'Picked 2/4', faces: 2 });
		expect(pickedOf(draw(snapshotOf('choose'), translatorOf(es)))).toEqual({
			words: 'Eligieron 2/4',
			faces: 2,
		});
		const all = { ...VIEWS.choose, picked: [ANA, CARO, BETO, DANI] };
		expect(pickedOf(draw(snapshotOf('choose', { view: all })))).toEqual({
			words: 'Picked 4/4',
			faces: 4,
		});
	});

	it('never waits on someone away who hasn’t picked, and counts one who picked before going', () => {
		expect(pickedOf(draw(snapshotOf('choose', { seats: away(DANI) })))?.words).toBe('Picked 2/3');
		expect(pickedOf(draw(snapshotOf('choose', { seats: away(CARO) })))?.words).toBe('Picked 2/4');
	});

	it('never reads more picked than it counts, as with one who left, or the audience’s seat', () => {
		const more = { ...VIEWS.choose, picked: [ANA, CARO, ZOE, '@publico'] };
		expect(pickedOf(draw(snapshotOf('choose', { view: more })))).toEqual({
			words: 'Picked 2/4',
			faces: 2,
		});
		const seats = SEATS.filter(({ id }) => id !== DANI);
		const left = { ...VIEWS.choose, picked: [ANA, CARO, BETO, DANI] };
		expect(pickedOf(draw(snapshotOf('choose', { view: left, seats })))).toEqual({
			words: 'Picked 3/3',
			faces: 3,
		});
	});

	it('shows who has picked to one who watches too', () => {
		expect(pickedOf(draw(snapshotOf('choose', { you: ZOE })))?.words).toBe('Picked 2/4');
	});

	it('puts the question and the hint away where the place is tight, the watcher’s line muted', () => {
		const tight = { ...TALL, low: true, tight: true };
		const html = drawChoose(snapshotOf('choose'), tight);
		expect(html).not.toContain(en.question);
		expect(html).not.toContain(t('choose.score', { points: DILEMMA_POINTS.match }));
		expect(halvesOf(html)).toHaveLength(2);
		const watching = drawChoose(snapshotOf('choose', { you: ZOE }), tight);
		expect(watching).toMatch(/<p class="watching muted[^"]*">/);
		expect(watching).not.toContain('class="panel');
	});

	it('lays the halves side by side, the first on the left, where the layout says', () => {
		const html = drawChoose(snapshotOf('choose'), { ...TALL, sideBySide: true });
		expect(html).toMatch(/<div class="duel side[^"]*"/);
		expect(halvesOf(html).map(({ side }) => side)).toEqual(['0', '1']);
		expect(html).toMatch(/class="half open wide/);
	});

	it('logs nothing of the pick, drawn or sent', () => {
		const spies = (['log', 'info', 'warn', 'error', 'debug', 'trace'] as const).map((method) =>
			vi.spyOn(console, method).mockImplementation(() => {}),
		);
		const own = { index: 3, role: 'player', choice: 0 };
		draw(snapshotOf('choose', { own }));
		drawChoose(snapshotOf('choose', { own }), TALL);
		const tap = { choice: 1 as const, question: 3, heard: own };
		const shown = shownPick(tap, { index: 3, heard: own, said: undefined, server: 0 });
		pickOf(VIEWS.choose, 0, { shown, open: true });
		const listeners: ((event: KeyboardEvent) => void)[] = [];
		const page = {
			body: null,
			activeElement: null,
			addEventListener: (_: string, listen: (event: KeyboardEvent) => void) =>
				listeners.push(listen),
			removeEventListener: () => {},
		};
		const at = { ownerDocument: page, closest: () => null } as unknown as HTMLElement;
		pickKeys(
			() => {},
			() => true,
		)(at);
		for (const listen of listeners)
			listen({ key: '2', preventDefault() {} } as unknown as KeyboardEvent);
		for (const spy of spies) expect(spy).not.toHaveBeenCalled();
	});
});

describe('a half', () => {
	const props = {
		side: 1 as const,
		text: 'Tacos forever',
		compact: false,
		sideBySide: false,
		label: 'B',
		yours: en['choose.yourPick'],
		onpick: () => {},
	};
	const drawHalf = (more: object) =>
		render(Option, { props: { ...props, look: 'mine' as const, ...more } }).body.replace(
			/<!--.*?-->/g,
			'',
		);

	it('marks the player’s pick with a badge, or a check before its words where it’s compact', () => {
		const full = drawHalf({});
		expect(full).toContain('class="badge');
		const compact = drawHalf({ compact: true });
		expect(compact).not.toContain('class="badge');
		expect(compact).toMatch(/<span class="marks[^"]*">[\s\S]*?<svg[^>]*width="26"/);
		expect(compact).toMatch(/<span class="line[^"]*">/);
		expect(drawHalf({ compact: true, sideBySide: true })).toMatch(/<span class="column[^"]*">/);
	});

	it('draws its words at the production client’s size for its form', () => {
		expect(drawHalf({})).toContain('font-size: 26px');
		expect(drawHalf({ sideBySide: true })).toContain('font-size: 34px');
		expect(drawHalf({ compact: true })).toContain('font-size: 20.8px');
	});

	it('shows its letter in a disc before its words, full or compact', () => {
		const letter = /<span class="letter[^"]*" aria-hidden="true">B<\/span>/;
		for (const more of [{}, { look: 'open' }, { compact: true }, { look: 'off' }]) {
			const html = drawHalf(more);
			expect(html, JSON.stringify(more)).toMatch(letter);
			expect(html.search(letter), JSON.stringify(more)).toBeLessThan(html.indexOf('Tacos'));
		}
	});

	it('is a button only while the player may pick it', () => {
		expect(drawHalf({})).toMatch(/^<button/);
		expect(drawHalf({ onpick: undefined, look: 'off' })).toMatch(/^<div[^>]*role="img"/);
	});

	it('is washed out as the side fewer picked, at the reveal, still ringed where it’s the player’s', () => {
		expect(drawHalf({ look: 'open', washed: true, onpick: undefined })).toMatch(
			/class="half open washed second/,
		);
		const mine = drawHalf({ washed: true, onpick: undefined });
		expect(mine).toMatch(/class="half mine washed second/);
		expect(mine).toContain('class="badge');
		expect(drawHalf({ onpick: undefined })).not.toContain('washed');
	});
});
