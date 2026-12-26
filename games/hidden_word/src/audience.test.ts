// Hidden Word drawn to HTML for someone in the room's audience, whose seat takes turns of its own,
// and for a member, in English and Spanish, as the production client draws it: on the seat's turn,
// the keys to vote a letter with and what the vote does, never "Risk the word"; on a player's, keys
// to look at; the audience's vote under the letter its seat asked for, for everyone, by the key of
// the seat's turn; its crowd wherever the seat shows, named "The audience (you)" in the turn order
// to someone in it; and no "Ready" for the audience at the word's result.
import type { GameSnapshot, GameTranslate } from '@partydita/game-kit';
import { AUDIENCE_SEAT, HIDDEN_WORD_POINTS, type HiddenWordPhaseViews } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	AUDIENCE_VIEWS,
	AUDIENCE_VOTE,
	audienceSnapshotOf,
	contextOf,
	crowdOf,
	kit,
	SEATS,
	snapshotOf,
	translatorOf,
	VIEWS,
} from './fixtures';
import Game from './Game.svelte';
import Turn from './phases/Turn.svelte';
import type { Play } from './play';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, texts: GameTranslate<typeof en> = t): string =>
	render(Game, { props: { context: contextOf(room, texts) } }).body.replace(/<!--.*?-->/g, '');

/** Each key, by its letter, and whether it can be pressed now. */
function keysOf(html: string): Map<string, boolean> {
	const keys = [...html.matchAll(/<button[^>]*class="key [^"]*"[^>]*>/g)];
	return new Map(
		keys.flatMap(([button]) => {
			const letter = /data-letter="([^"]+)"/.exec(button)?.[1];
			return letter === undefined ? [] : [[letter, !/aria-disabled="true"/.test(button)]];
		}),
	);
}

/** The audience's line as game-kit's texts say it in the tests: its key, then its values. */
const line = (option: string, percent: number): string =>
	kit('kit.audienceLine', { option, percent });

/**
 * The audience's line as drawn: its words where it shows, `kept` where it only keeps its place,
 * unseen, or undefined where it has none.
 */
function audienceLineOf(html: string): string | undefined {
	const found = /<p class="line([^"]*)"[^>]*>[\s\S]*?<span class="words[^"]*">([^<]*)<\/span>/.exec(
		html,
	);
	if (found === null) return undefined;
	return /\bkept\b/.test(found[1] ?? '') ? 'kept' : (found[2] ?? '').trim();
}

/** What the audience's vote says under the turn, as drawn: its words, and whether they show. */
function voteOf(html: string): { words: string; shown: boolean } | undefined {
	const found = /<p class="vote([^"]*)">([^<]*)<\/p>/.exec(html);
	if (found === null) return undefined;
	return { words: (found[2] ?? '').trim(), shown: !/\bunseen\b/.test(found[1] ?? '') };
}

/** A member's screen, Beto's, with the room's audience as `crowd` says. */
const member = (phase: string, view: unknown, crowd = crowdOf()): GameSnapshot => ({
	...snapshotOf(phase, { view }),
	crowd,
});

describe('the audience’s turn, to someone in the audience', () => {
	it('lets them press a letter not asked yet, as a player on their turn', () => {
		const keys = keysOf(draw(audienceSnapshotOf('turn')));
		expect(keys.get('q')).toBe(true);
		expect(keys.get('p')).toBe(true);
		// Asked already, in the word or not.
		expect(keys.get('a')).toBe(false);
		expect(keys.get('z')).toBe(false);
	});

	it('says their letter is a vote, and the most voted is asked for, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(audienceSnapshotOf('turn'), texts);
			expect(html, language).toContain(`<p class="vote svelte-`);
			expect(html, language).toContain(`>${texts('audience.turn')}</p>`);
			expect(html, language).not.toContain(texts('turn.help', HIDDEN_WORD_POINTS));
			expect(html, language).not.toContain(texts('turn.helpShort'));
		}
	});

	it('never offers to risk the word', () => {
		expect(draw(audienceSnapshotOf('turn'))).not.toContain(t('guess.open'));
		// A player still risks it on their own turn.
		expect(draw(snapshotOf('turn', { you: 'p-dani' }))).toContain(t('guess.open'));
	});

	it('is their turn in the header, as the seat is theirs', () => {
		const html = draw(audienceSnapshotOf('turn'));
		expect(html).toContain(`<span class="chip svelte-`);
		expect(html).toContain(t('phase.yourTurn'));
	});

	it('says which letter they voted for, once they did, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = drawTurn(texts, 'p');
			expect(html, language).toContain(`>${texts('audience.voted', { letter: 'P' })}</p>`);
			expect(html, language).not.toContain(texts('audience.turn'));
			expect(drawTurn(texts, 'ñ'), language).toContain(texts('audience.voted', { letter: 'Ñ' }));
		}
	});

	it('plays alike as a round of the Zapping', () => {
		const html = draw({ ...audienceSnapshotOf('turn'), asRound: true });
		expect(keysOf(html).get('q')).toBe(true);
		expect(html).toContain(t('audience.turn'));
		expect(html).not.toContain(t('guess.open'));
	});
});

describe('someone in the audience, off the seat’s turn', () => {
	it('presses nothing on a player’s turn, and isn’t told to vote', () => {
		const html = draw(audienceSnapshotOf('turn', { view: AUDIENCE_VIEWS.asked }));
		expect([...keysOf(html).values()].every((on) => !on)).toBe(true);
		expect(voteOf(html)).toEqual({ words: t('audience.turn'), shown: false });
		expect(html).not.toContain(t('guess.open'));
	});

	it('keeps the place of what a vote says, and of the audience’s line, from the word’s start, unseen until said, so that nothing moves as the seat’s turn comes and goes', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const off = draw(audienceSnapshotOf('turn', { view: AUDIENCE_VIEWS.asked }), texts);
			const on = draw(audienceSnapshotOf('turn'), texts);
			const after = draw(
				audienceSnapshotOf('turn', { view: AUDIENCE_VIEWS.asked, crowd: crowdOf(AUDIENCE_VOTE) }),
				texts,
			);
			expect([voteOf(off), voteOf(on), voteOf(after)], language).toEqual([
				{ words: texts('audience.turn'), shown: false },
				{ words: texts('audience.turn'), shown: true },
				{ words: texts('audience.turn'), shown: false },
			]);
			expect([audienceLineOf(off), audienceLineOf(on), audienceLineOf(after)], language).toEqual([
				'kept',
				'kept',
				line('P', 67),
			]);
		}
		// A player keeps the audience's line's place too, while the seat plays the word.
		expect(audienceLineOf(draw(member('turn', AUDIENCE_VIEWS.turn)))).toBe('kept');
		// Without the seat at the table, there's none to keep.
		expect(audienceLineOf(draw(snapshotOf('turn')))).toBeUndefined();
	});

	it('watches the word before the seat sits, until the next one seats it', () => {
		const html = draw(audienceSnapshotOf('turn', { view: VIEWS.turn }));
		expect(html).toContain(t('watching'));
		expect([...keysOf(html).values()].every((on) => !on)).toBe(true);
	});

	it('isn’t asked to be ready at the word’s result, which waits only for the people', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			const html = draw(audienceSnapshotOf('word_result'), texts);
			expect(html, language).not.toContain(texts('result.ready', { ready: 1, total: 4 }));
			expect(html, language).not.toMatch(/class="foot/);
		}
		// A player still is.
		expect(draw(snapshotOf('word_result'))).toContain(t('result.ready', { ready: 1, total: 4 }));
	});
});

describe('the audience’s vote under the letter its seat asked for', () => {
	it('shows its letter and its share of every vote, to everyone, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const room of [
				audienceSnapshotOf('turn', { view: AUDIENCE_VIEWS.asked, crowd: crowdOf(AUDIENCE_VOTE) }),
				member('turn', AUDIENCE_VIEWS.asked, crowdOf(AUDIENCE_VOTE)),
			]) {
				const html = draw(room, texts);
				expect(html, `${language} ${room.you}`).toContain(line('P', 67));
				// Under the turn's line, which says the seat asked for it.
				expect(html.indexOf('class="last'), language).toBeLessThan(html.indexOf(line('P', 67)));
			}
		}
	});

	it('names nobody who voted', () => {
		const html = draw(member('turn', AUDIENCE_VIEWS.asked, crowdOf(AUDIENCE_VOTE)));
		const said = /<p class="line[^"]*">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? '';
		expect(said.replace(/<[^>]+>/g, '').trim()).toBe(line('P', 67));
	});

	it('shows the vote whose key is the seat’s turn’s, and no other turn’s, by the contract’s keys', () => {
		const asked = AUDIENCE_VIEWS.asked;
		// The seat asked on turn 8 of word 2, and the view is on Ana's turn after it, 9.
		expect(asked.round).toBe(2);
		expect(asked.turn).toBe(9);
		expect(draw(member('turn', asked, crowdOf({ ...AUDIENCE_VOTE, key: '2:8' })))).toContain(
			line('P', 67),
		);
		for (const key of ['2:9', '2:7', '1:8', '3:8', '2:18', '12:8', '8', '2', 'v2', '2:8r', '']) {
			const html = draw(member('turn', asked, crowdOf({ ...AUDIENCE_VOTE, key })));
			expect(audienceLineOf(html), key).toBe('kept');
		}
	});

	it('shows nothing for another game’s vote, or a move that isn’t the seat’s', () => {
		const asked = AUDIENCE_VIEWS.asked;
		for (const [why, room] of [
			['another game', member('turn', asked, crowdOf({ ...AUDIENCE_VOTE, game: 'quiz' }))],
			['the Zapping', member('turn', asked, crowdOf({ ...AUDIENCE_VOTE, game: 'shuffle' }))],
			['held back', member('turn', asked, crowdOf(null))],
			['no crowd', snapshotOf('turn', { view: asked })],
			['a player’s move', member('turn', AUDIENCE_VIEWS.turn, crowdOf(AUDIENCE_VOTE))],
			[
				'the seat’s turn that ran out',
				member(
					'turn',
					{ ...asked, last: { kind: 'timeout', by: AUDIENCE_SEAT } },
					crowdOf(AUDIENCE_VOTE),
				),
			],
		] as const) {
			expect(audienceLineOf(draw(room)), why).toBe('kept');
		}
	});
});

describe('the audience’s seat', () => {
	it('draws as its crowd in the header on its turn, in the turn order and in the result', () => {
		const turn = draw(member('turn', AUDIENCE_VIEWS.turn));
		const header = turn.slice(0, turn.indexOf('class="seats'));
		expect(header).toContain('class="crowd');
		expect(turn.slice(turn.indexOf('class="seats'))).toContain('class="crowd');
		const result = draw(member('word_result', AUDIENCE_VIEWS.word_result));
		expect(result.slice(result.indexOf('class="ranked'))).toContain('class="crowd');
	});

	it('is named for whose turn it is, to a member', () => {
		expect(draw(member('turn', AUDIENCE_VIEWS.turn))).toContain(
			t('phase.turnOf', { name: kit('scoreboard.audience') }),
		);
	});

	it('is “The audience (you)” in the turn order, to someone in the audience, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			for (const view of [AUDIENCE_VIEWS.turn, AUDIENCE_VIEWS.asked]) {
				const names = orderNamesOf(draw(audienceSnapshotOf('turn', { view }), texts));
				// Caro, Dani, the seat, Ana and Beto, in the word's order.
				expect(names, language).toEqual([
					'Caro',
					'Dani',
					kit('kit.you', { name: kit('scoreboard.audience') }),
					'Ana',
					'Beto',
				]);
				expect(names, language).not.toContain(texts('you'));
			}
		}
	});

	it('is “The audience” in the turn order to a player, whose own seat is “you”', () => {
		for (const [language, texts] of Object.entries(LANGUAGES)) {
			expect(orderNamesOf(draw(member('turn', AUDIENCE_VIEWS.turn), texts)), language).toEqual([
				'Caro',
				'Dani',
				kit('scoreboard.audience'),
				'Ana',
				texts('you'),
			]);
		}
	});
});

/** The turn order's names, in its order. */
function orderNamesOf(html: string): string[] {
	const order = html.slice(html.indexOf('class="seats'), html.indexOf('</ol>'));
	return [...order.matchAll(/<span class="name[^"]*">([\s\S]*?)<\/span>/g)].map(
		([, name]) => name?.trim() ?? '',
	);
}

describe('the audience’s texts', () => {
	const params = (text: string): string[] =>
		[...text.matchAll(/\{(\w+)\}/g)].map(([, name]) => name ?? '').sort();

	it('have the same keys and parameters in both languages, none empty', () => {
		const keys = Object.keys(en).filter((key) => key.startsWith('audience.'));
		expect(keys.sort()).toEqual(['audience.turn', 'audience.voted']);
		for (const key of keys) {
			const english = en[key as keyof typeof en];
			const spanish = es[key as keyof typeof en];
			expect(spanish.trim(), key).not.toBe('');
			expect(english.trim(), key).not.toBe('');
			expect(params(spanish), key).toEqual(params(english));
		}
		expect(params(es['audience.voted'])).toEqual(['letter']);
	});
});

/** The seat's turn drawn alone, once someone in the audience voted `voted`. */
function drawTurn(texts: GameTranslate<typeof en>, voted: string): string {
	const play: Play = {
		t: texts,
		kit,
		clock: { now: () => 0 },
		you: AUDIENCE_SEAT,
		seatOf: (id) => SEATS.find((seat) => seat.id === id),
		nameOf: (id) => SEATS.find((seat) => seat.id === id)?.name ?? id,
		labelOf: (id) => id,
		send() {},
		claimBack: () => () => {},
		sound: { play() {} },
	};
	const risking = { typed: null, left: null, open() {}, cancel() {}, type() {}, erase() {} };
	const view = AUDIENCE_VIEWS.turn as unknown as HiddenWordPhaseViews['turn'];
	return render(Turn, {
		props: {
			view,
			play,
			watching: false,
			mine: true,
			audience: true,
			voted,
			risking,
			short: false,
		},
	}).body.replace(/<!--.*?-->/g, '');
}

describe('the header’s points chip, in the audience', () => {
	/** What the chip reads. */
	const chipOf = (html: string): string =>
		(/<span class="label[^"]*">([\s\S]*?)<\/span>\s*<\/button>/.exec(html)?.[1] ?? '')
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();

	it('reads “Points” until the seat scores, then the seat’s total', () => {
		for (const texts of [en, es]) {
			const t = translatorOf(texts);
			expect(chipOf(draw(audienceSnapshotOf('turn'), t))).toBe(kit('kit.scores'));
			const asked = audienceSnapshotOf('turn', { view: AUDIENCE_VIEWS.asked });
			expect(chipOf(draw(asked, t))).toBe(t('points', { count: 1 }));
		}
	});
});
