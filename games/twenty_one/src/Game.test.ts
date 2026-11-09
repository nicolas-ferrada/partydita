// The game's screen drawn to HTML, in every phase, in English and Spanish, as one who plays, the
// host and one who watches, as the production client frames it: the hand's number, or the game's
// end, the points as its duel words them, the timer and the rules. A hand's result is drawn once
// every hand turned, unless a test says otherwise.
import { pointsOf, type GameSnapshot, type GameTranslate } from '@partydita/game-kit';
import { TWENTY_ONE_PHASES, twentyOneTurnAt, type TwentyOnePhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	contextOf,
	DEADLINE,
	kit,
	PLAY_ENDS_AT,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en: translatorOf(en), es: translatorOf(es) } as const;
const t = LANGUAGES.en;

/** The moment the fixtures' hand turns face up, on the server's clock. */
const TURNED = twentyOneTurnAt(VIEWS.result);

/**
 * The screen's HTML at `now` on the server's clock, without the markers Svelte leaves for
 * hydration: by default, at the start of the hand's clock, or once its result turned.
 */
const draw = (
	room: GameSnapshot,
	texts: GameTranslate<typeof en> = t,
	now = room.phase === 'result' ? TURNED : 0,
): string =>
	render(Game, { props: { context: contextOf(room, texts, undefined, now) } }).body.replace(
		/<!--.*?-->/g,
		'',
	);

/** The header's title as it reads. */
const titleOf = (html: string): string =>
	(/<h2 class="title[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '').trim();

/** The timer's seconds as it shows them, and whether they're urgent. */
function timerOf(html: string): { seconds: string; urgent: boolean } | null {
	const timer = /<span class="([^"]*)" role="timer"[^>]*aria-label="kit\.secondsLeft (\d+)"/.exec(
		html,
	);
	if (timer === null) return null;
	return { seconds: timer[2] ?? '', urgent: /\burgent\b/.test(timer[1] ?? '') };
}

/** Each phase's title as the header says it. */
const TITLES = {
	en: { play: 'Hand 3/10', result: 'Hand 3/10', game_over: 'Game over' },
	es: { play: 'Mano 3/10', result: 'Mano 3/10', game_over: 'Fin de la partida' },
} as const satisfies Record<keyof typeof LANGUAGES, Record<TwentyOnePhase, string>>;

describe('Game', () => {
	it('frames every phase under its title, the points and the rules, in each language', () => {
		for (const [language, texts] of Object.entries(LANGUAGES) as [
			keyof typeof LANGUAGES,
			GameTranslate<typeof en>,
		][]) {
			for (const phase of TWENTY_ONE_PHASES) {
				const html = draw(snapshotOf(phase), texts);
				const at = `${language} ${phase}`;
				expect(titleOf(html), at).toBe(TITLES[language][phase]);
				expect(html, at).toContain(`>${pointsOf(kit, VIEWS[phase].scores[BETO])}<`);
				expect(html, at).toContain(`aria-label="${kit('kit.rules')}"`);
				expect(html, at).not.toContain(texts('unknown'));
			}
		}
	});

	it('words the points as the production client’s duel does, game-kit’s own', () => {
		expect(draw(snapshotOf('play'))).toContain(`>${kit('kit.point')}<`);
		expect(draw(snapshotOf('result'))).toContain(`>${kit('kit.points', { count: 2 })}<`);
	});

	it('counts the hand down to its own clock while it’s played, urgent in its last seconds', () => {
		expect(timerOf(draw(snapshotOf('play')))).toEqual({
			seconds: String(PLAY_ENDS_AT / 1000),
			urgent: false,
		});
		const closing = { ...VIEWS.play, playEndsAt: 3_000 };
		expect(timerOf(draw(snapshotOf('play', { view: closing })))).toEqual({
			seconds: '3',
			urgent: true,
		});
	});

	it('counts the result and the podium down to the phase’s deadline, urgent in their last seconds too', () => {
		for (const phase of ['result', 'game_over'] as const) {
			expect(timerOf(draw(snapshotOf(phase), t, 0)), phase).toEqual({
				seconds: String(DEADLINE / 1000),
				urgent: false,
			});
			expect(timerOf(draw(snapshotOf(phase, { deadline: 3_000 }), t, 0)), phase).toEqual({
				seconds: '3',
				urgent: true,
			});
		}
	});

	it('gives one who watches “Points” for a total', () => {
		/** What the points chip reads. */
		const chipOf = (html: string): string | undefined =>
			/<button[^>]*class="chip[^"]*"[\s\S]*?<span class="label[^"]*">([^<]*)<\/span>/.exec(
				html,
			)?.[1];
		for (const phase of TWENTY_ONE_PHASES) {
			expect(chipOf(draw(snapshotOf(phase, { you: ZOE }))), phase).toBe(kit('kit.scores'));
			expect(chipOf(draw(snapshotOf(phase))), phase).toBe(pointsOf(kit, VIEWS[phase].scores[BETO]));
		}
	});

	it('gives the host “End game”, and no one else', () => {
		for (const phase of TWENTY_ONE_PHASES) {
			expect(draw(snapshotOf(phase, { you: ANA })), phase).toContain(kit('kit.endGame'));
			expect(draw(snapshotOf(phase)), phase).not.toContain(kit('kit.endGame'));
		}
	});

	it('says the game’s line as it starts, where the room said it started', () => {
		const started = { ...snapshotOf('play'), started: true };
		expect(draw(started)).toContain(t('startLine'));
		expect(draw(started, LANGUAGES.es)).toContain(es.startLine);
		expect(draw(snapshotOf('play'))).not.toContain(t('startLine'));
	});

	it('says a part it can’t draw doesn’t show in this version, in each language', () => {
		expect(draw(snapshotOf('auction'))).toContain(t('unknown'));
		expect(draw(snapshotOf('auction'), LANGUAGES.es)).toContain(es.unknown);
		const off = { ...VIEWS.result, result: null };
		expect(draw(snapshotOf('result', { view: off }))).toContain(t('unknown'));
		const dealer = { ...VIEWS.play, rules: 'v1' };
		expect(draw(snapshotOf('play', { view: dealer }))).toContain(t('unknown'));
	});
});
