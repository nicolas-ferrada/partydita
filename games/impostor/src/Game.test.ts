// The game's screen drawn to HTML, in every phase, as a civilian, the impostor and one who watches:
// each phase draws from the views alone, the word shows only on a civilian's own screen until the
// round's result makes it public, and the scores are the server's, as they are.
import type { GameSnapshot } from '@partydita/game-kit';
import { AUDIENCE_SEAT, IMPOSTOR_PHASES, type ImpostorPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	contextOf,
	DANI,
	englishOf,
	kit,
	PRIVATE,
	SEATED_PHASES,
	snapshotOf,
	VIEWS,
	WORD,
	ZOE,
} from './fixtures';
import Game from './Game.svelte';
import { en } from './texts/en';

const t = englishOf(en);

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/**
 * Each row of the scoreboard, top to bottom, as a screen reader reads it: what's hidden from it is
 * left out, as each number on screen, which it hears in words.
 */
function scoreRows(html: string): string[] {
	const board = /<section class="scoreboard[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
	return [...board.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => {
		let said = row ?? '';
		// Innermost first, until none is left, as an avatar holds its own hidden initial.
		for (let before = ''; before !== said;) {
			before = said;
			said = said.replace(/<span[^>]*aria-hidden="true"[^>]*>[^<]*<\/span>/g, '');
		}
		return said
			.replace(/<[^>]+>/g, ' ')
			.replace(/\s+/g, ' ')
			.trim();
	});
}

/** The view of `phase` with the word card hidden until tapped, as the options may say. */
const hidden = (phase: ImpostorPhase): object => ({
	...VIEWS[phase],
	options: { hideWord: 'on', rounds: 3, region: '', timeScale: 1 },
});

/** Each phase, by a text only it shows to Beto, who plays it and doesn't host. */
const SAYS: { readonly [Phase in ImpostorPhase]: string } = {
	role_reveal: t('reveal.gotIt'),
	clues: t('clues.yourTurn'),
	discussion: t('discussion.ready'),
	vote: t('vote.title'),
	vote_result: t('result.tie', { names: 'Ana, Dani' }),
	impostor_guess: t('guess.theirs', { name: 'Dani' }),
	round_result: t('round.caught'),
	game_over: t('podium.tie', { names: 'Ana, Caro' }),
};

// Until the round's result, where the word is public. The caught impostor's options hold it too,
// with the others, so that phase is left out of the word's checks.
const SECRET_PHASES: readonly ImpostorPhase[] = [
	'role_reveal',
	'clues',
	'discussion',
	'vote',
	'vote_result',
];

describe('Game', () => {
	it('draws each phase from its views', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const own = SEATED_PHASES.includes(phase) ? PRIVATE.civilian() : null;
			expect(draw(snapshotOf(phase, { own })), phase).toContain(SAYS[phase]);
		}
	});

	it('shows a civilian their word where their card shows', () => {
		for (const phase of ['role_reveal', 'clues', 'discussion', 'vote'] as const) {
			expect(draw(snapshotOf(phase, { own: PRIVATE.civilian() })), phase).toContain(WORD);
		}
	});

	it('keeps the card face down until tapped where the options hide it', () => {
		for (const phase of ['role_reveal', 'clues', 'discussion', 'vote'] as const) {
			const html = draw(snapshotOf(phase, { view: hidden(phase), own: PRIVATE.civilian() }));
			expect(html, phase).not.toContain(WORD);
			expect(html, phase).toContain(t('card.show'));
		}
	});

	it('never shows the word to the impostor, nor to one who watches', () => {
		for (const phase of SECRET_PHASES) {
			const impostor = draw(snapshotOf(phase, { own: PRIVATE.impostor() }));
			expect(impostor, phase).not.toContain(WORD);
			const watching = draw(
				snapshotOf(phase, { you: ZOE, watching: true, own: PRIVATE.spectator() }),
			);
			expect(watching, phase).not.toContain(WORD);
		}
		expect(draw(snapshotOf('role_reveal', { own: PRIVATE.impostor() }))).toContain(
			t('card.impostor'),
		);
	});

	it('never shows a word that lags from the round before', () => {
		const html = draw(snapshotOf('role_reveal', { own: PRIVATE.civilian(1) }));
		expect(html).not.toContain(WORD);
		expect(html).toContain(t('card.waiting'));
	});

	it('tells one who watches they’ll play the next round, with nothing to press for the game', () => {
		for (const phase of IMPOSTOR_PHASES.filter((phase) => phase !== 'game_over')) {
			const html = draw(snapshotOf(phase, { you: ZOE, watching: true, own: null }));
			expect(html, phase).toContain(t('bar.watching'));
			expect(html, phase).not.toContain(t('reveal.gotIt'));
			expect(html, phase).not.toContain(t('clues.send'));
			expect(html, phase).not.toContain(t('discussion.ready'));
		}
	});

	it('shows the clue’s field only on the player’s own turn', () => {
		const theirs = { ...VIEWS.clues, currentTurn: DANI, turn: 1 };
		expect(draw(snapshotOf('clues', { view: theirs, own: PRIVATE.civilian() }))).not.toContain(
			t('clues.field'),
		);
		expect(draw(snapshotOf('clues', { own: PRIVATE.civilian() }))).toContain(t('clues.field'));
	});

	it('gives the caught impostor the options to pick from, and everyone else none', () => {
		const view = VIEWS.impostor_guess;
		const caught = draw(snapshotOf('impostor_guess', { you: DANI, view, own: PRIVATE.impostor() }));
		expect(caught).toContain(t('guess.yours'));
		expect(caught).toMatch(/<button[^>]*>\s*plum\s*<\/button>/);
		const other = draw(snapshotOf('impostor_guess', { view, own: PRIVATE.civilian() }));
		expect(other).not.toMatch(/<button[^>]*>\s*plum\s*<\/button>/);
	});

	it('gives the host their controls, and nobody else', () => {
		const host = draw(snapshotOf('clues', { host: BETO, own: PRIVATE.civilian() }));
		expect(host).toContain(t('host.endGame'));
		expect(host).toContain(t('clues.skip'));
		const other = draw(snapshotOf('clues', { host: ANA, own: PRIVATE.civilian() }));
		expect(other).not.toContain(t('host.endGame'));
		expect(other).not.toContain(t('clues.skip'));
		expect(draw(snapshotOf('discussion', { host: BETO }))).toContain(t('discussion.startVote'));
		expect(draw(snapshotOf('round_result', { host: BETO }))).toContain(t('round.next'));
		expect(draw(snapshotOf('game_over', { host: BETO }))).toContain(t('podium.finish'));
		expect(draw(snapshotOf('game_over', { host: ANA }))).not.toContain(t('podium.finish'));
	});

	it('holds what the player could press while the room opens again, and says so', () => {
		const html = draw(snapshotOf('role_reveal', { live: false, own: PRIVATE.civilian() }));
		expect(html).toContain(t('bar.reconnecting'));
		expect(html).toMatch(new RegExp(`<button[^>]*disabled[^>]*>\\s*${t('reveal.gotIt')}`));
	});

	it('shows the round’s result with the scoreboard: the server’s totals as they are, and the round’s points', () => {
		// The fixture's totals leave the round's points out: the board shows them as they come.
		expect(scoreRows(draw(snapshotOf('round_result')))).toEqual([
			`${kit('scoreboard.place', { place: 1 })} Beto ${kit('scoreboard.you')} ${kit('scoreboard.round', { points: 2 })} ${kit('scoreboard.total', { points: 2 })}`,
			`${kit('scoreboard.place', { place: 2 })} Ana ${kit('scoreboard.round', { points: 2 })} ${kit('scoreboard.total', { points: 1 })}`,
			`${kit('scoreboard.tied', { place: 3 })} Caro ${kit('scoreboard.round', { points: 2 })} ${kit('scoreboard.total', { points: 0 })}`,
			`${kit('scoreboard.tied', { place: 3 })} Dani ${kit('scoreboard.total', { points: 0 })}`,
		]);
	});

	it('says nobody scored a round that gave no points, unless it says it was cut short', () => {
		const view = VIEWS.round_result as { readonly result: object };
		const none = { ...view, result: { ...view.result, outcome: 'escaped', points: {} } };
		expect(draw(snapshotOf('round_result', { view: none }))).toContain(t('round.noPoints'));
		const cut = { ...view, result: { ...view.result, outcome: 'aborted', points: {} } };
		expect(draw(snapshotOf('round_result', { view: cut }))).not.toContain(t('round.noPoints'));
		expect(draw(snapshotOf('round_result'))).not.toContain(t('round.noPoints'));
	});

	it('shows the podium with the winners the server names, those who left keeping their points', () => {
		const view = {
			...VIEWS.game_over,
			scores: { [ANA]: 5, [BETO]: 4, 'p-gone': 6, [AUDIENCE_SEAT]: 1 },
			winners: [ANA],
		};
		const html = draw(snapshotOf('game_over', { view }));
		expect(html).toContain(t('podium.winner', { name: 'Ana' }));
		expect(scoreRows(html)).toEqual([
			`${kit('scoreboard.place', { place: 1 })} ${kit('scoreboard.gone')} ${kit('scoreboard.total', { points: 6 })}`,
			`${kit('scoreboard.place', { place: 2 })} Ana ${kit('scoreboard.winner')} ${kit('scoreboard.total', { points: 5 })}`,
			`${kit('scoreboard.place', { place: 3 })} Beto ${kit('scoreboard.you')} ${kit('scoreboard.total', { points: 4 })}`,
			`${kit('scoreboard.place', { place: 4 })} ${kit('scoreboard.audience')} ${kit('scoreboard.total', { points: 1 })}`,
		]);
	});

	it('names everyone tied at the top, as the server does', () => {
		const html = draw(snapshotOf('game_over'));
		expect(html).toContain(t('podium.tie', { names: 'Ana, Caro' }));
		const rows = scoreRows(html);
		expect(rows.filter((row) => row.includes(kit('scoreboard.winner')))).toEqual([
			`${kit('scoreboard.tied', { place: 1 })} Ana ${kit('scoreboard.winner')} ${kit('scoreboard.total', { points: 5 })}`,
			`${kit('scoreboard.tied', { place: 1 })} Caro ${kit('scoreboard.winner')} ${kit('scoreboard.total', { points: 5 })}`,
		]);
	});

	it('offers the scores, closed, under a phase that doesn’t show them itself', () => {
		for (const phase of IMPOSTOR_PHASES) {
			for (const room of [
				snapshotOf(phase, { own: PRIVATE.civilian() }),
				snapshotOf(phase, { you: ZOE, watching: true, own: null }),
			]) {
				const html = draw(room);
				const offered = html.includes(kit('scoreboard.show'));
				expect(offered, phase).toBe(phase !== 'round_result' && phase !== 'game_over');
				if (offered) {
					expect(html, phase).toMatch(/<button[^>]*aria-expanded="false"/);
					expect(scoreRows(html), phase).toEqual([]);
				}
			}
		}
	});

	it('says a phase this version doesn’t know doesn’t show, and draws nothing of it', () => {
		const html = draw(snapshotOf('encore', { view: VIEWS.clues, own: PRIVATE.civilian() }));
		expect(html).toContain(t('unknown'));
		expect(html).not.toContain(WORD);
	});
});
