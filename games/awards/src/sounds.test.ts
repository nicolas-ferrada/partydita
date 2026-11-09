// The ceremony's sounds, the production client's at its moments, each for news this screen saw: the
// timer's tick on the drumroll's beats; at the reveal, the sad one for an award that teases, the
// round's win for its winners and the right answer's for everyone else; and as the night's table
// comes, the game's win for the MVP's winners and the reveal for everyone else.
import { SOUND_FILES, type GameSound } from '@partydita/game-kit';
import { AUDIENCE_SEAT } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, snapshotOf, VIEWS } from './fixtures';
import { followNews, NO_NEWS, seenOf } from './news';
import { screenOf, type Screen } from './screen';
import { AWARDS_SOUNDS, awardsSounds, soundsIn } from './sounds';

type Phase = keyof typeof VIEWS;

/** The screen in `phase`, as `you` sees it, with its view changed by `change`. */
const at = (phase: Phase, you: string = BETO, change: object = {}, live = true): Screen =>
	screenOf(snapshotOf(phase, { you, view: { ...VIEWS[phase], ...change }, live }));

const SHOWN = VIEWS.award.shownAt;
const REVEAL = VIEWS.award.revealAt;

/** An award as the view gives it, with `winners`. */
const award = (id: string, winners: readonly string[], game: string | null = 'rate') => ({
	id,
	game,
	winners,
	value: 3,
});

describe('soundsIn', () => {
	it('ticks on the drumroll’s beats', () => {
		expect(soundsIn({ ...NO_NEWS, beat: true }, BETO)).toEqual(['tick']);
	});

	it('plays the sad one at the reveal of an award that teases, its winners’ screens included', () => {
		for (const you of [BETO, CARO]) {
			for (const id of ['voided', 'kamikaze', 'lantern', 'misread']) {
				expect(soundsIn({ ...NO_NEWS, revealed: award(id, [BETO]) }, you), `${id} ${you}`).toEqual([
					'lose',
				]);
			}
		}
	});

	it('plays the round’s win at the reveal for its winners, and the right answer’s for everyone else', () => {
		for (const id of ['telepath', 'all_rounder', 'mvp', 'a_newer_award']) {
			const revealed = award(id, [ANA, BETO]);
			expect(soundsIn({ ...NO_NEWS, revealed }, BETO), id).toEqual(['roundWin']);
			expect(soundsIn({ ...NO_NEWS, revealed }, ANA), id).toEqual(['roundWin']);
			expect(soundsIn({ ...NO_NEWS, revealed }, CARO), id).toEqual(['correct']);
		}
		const audience = award('mvp', [AUDIENCE_SEAT], null);
		expect(soundsIn({ ...NO_NEWS, revealed: audience }, BETO)).toEqual(['correct']);
	});

	it('plays the game’s win as the night’s table comes for the MVP’s winners, and the reveal for everyone else', () => {
		expect(soundsIn({ ...NO_NEWS, table: { mvps: [ANA, BETO] } }, BETO)).toEqual(['gameWin']);
		expect(soundsIn({ ...NO_NEWS, table: { mvps: [ANA] } }, BETO)).toEqual(['reveal']);
		// A ceremony with no MVP.
		expect(soundsIn({ ...NO_NEWS, table: { mvps: [] } }, BETO)).toEqual(['reveal']);
	});

	it('plays nothing with no news', () => {
		expect(soundsIn(NO_NEWS, BETO)).toEqual([]);
	});
});

/** What the page plays through a ceremony, each step a screen and the server's clock then. */
function played(steps: readonly (readonly [Screen, number | null])[]): string[] {
	const files: string[] = [];
	const sound: GameSound = { load() {}, play: (url) => void files.push(url) };
	const sounds = awardsSounds(sound);
	const follow = followNews();
	for (const [screen, now] of steps) sounds.hear(follow(seenOf(screen, now)), screen.you);
	const names = new Map(Object.entries(SOUND_FILES).map(([name, url]) => [url, name]));
	return files.map((url) => names.get(url) ?? url);
}

/** The award at `index`, `given`, shown 10 s after the one before it, with the fixtures' drumroll. */
const awardAt = (index: number, given: object) =>
	at('award', BETO, {
		index,
		award: given,
		shownAt: SHOWN + index * 10_000,
		revealAt: REVEAL + index * 10_000,
	});

/**
 * The award on `screen`, as the screen reads the server's clock at each of its beats, at its reveal
 * and a while after it.
 */
const throughAward = (screen: Screen) => {
	const shown = screen.game?.phase === 'award' ? screen.game.view.shownAt : 0;
	return [0, 650, 1150, 1550, 1850, 2080, 2250, 2380, 2500, 3000].map(
		(ms) => [screen, shown + ms] as const,
	);
};

describe('awardsSounds', () => {
	it('fetches its sounds as it mounts', () => {
		const loaded: string[][] = [];
		awardsSounds({ load: (urls) => void loaded.push([...urls]), play() {} });
		expect(loaded).toEqual([AWARDS_SOUNDS.map((effect) => SOUND_FILES[effect])]);
		expect([...AWARDS_SOUNDS].sort()).toEqual(
			['correct', 'gameWin', 'lose', 'reveal', 'roundWin', 'tick'].sort(),
		);
	});

	it('plays each at its moment through a ceremony, once', () => {
		const mvp = award('mvp', [BETO], null);
		const table = at('table', BETO, { awards: [mvp] });
		const steps = [
			[at('intro'), 10_000],
			// Caro's award: seven beats after the one it shows on, then the right answer's.
			...throughAward(awardAt(0, VIEWS.award.award)),
			// Ana's, which teases.
			...throughAward(awardAt(1, award('voided', [ANA], 'tutti_frutti'))),
			// Beto's, the MVP.
			...throughAward(awardAt(2, mvp)),
			[table, 60_000],
			[table, 61_000],
		] as const;
		const ticks = Array.from({ length: 7 }, () => 'tick');
		expect(played(steps)).toEqual([
			...ticks,
			'correct',
			...ticks,
			'lose',
			...ticks,
			'roundWin',
			'gameWin',
		]);
	});

	it('plays the reveal at the night’s table for one who isn’t its MVP, one who watches included', () => {
		expect(
			played([
				[at('award', ANA), REVEAL],
				[at('table', ANA), 31_000],
			]),
		).toEqual(['gameWin']);
		expect(
			played([
				[at('award', CARO), REVEAL],
				[at('table', CARO), 31_000],
			]),
		).toEqual(['reveal']);
		const watching = (phase: Phase) =>
			screenOf(snapshotOf(phase, { you: 'p-zoe', watching: true }));
		expect(
			played([
				[watching('award'), REVEAL],
				[watching('table'), 31_000],
			]),
		).toEqual(['reveal']);
	});

	it('plays nothing on a screen that comes in after a reveal or on the table', () => {
		expect(
			played([
				[at('award'), REVEAL],
				[at('award'), REVEAL + 3_000],
			]),
		).toEqual([]);
		expect(
			played([
				[at('table'), 31_000],
				[at('table'), 35_000],
			]),
		).toEqual([]);
	});

	it('plays nothing again as the room opens again, nor what came while it did', () => {
		const away = at('award', BETO, {}, false);
		expect(
			played([
				[at('award'), SHOWN + 2_000],
				[at('award'), SHOWN + 2_100],
				[away, REVEAL],
				[at('award'), REVEAL + 200],
				[at('table', BETO, {}, false), 31_000],
				[at('table'), 31_500],
			]),
		).toEqual(['tick']);
		expect(
			played([
				[at('award'), REVEAL - 50],
				[at('award'), REVEAL],
				[away, REVEAL + 100],
				[at('award'), REVEAL + 200],
			]),
		).toEqual(['correct']);
	});
});
