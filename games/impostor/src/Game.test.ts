// The game's screen drawn to HTML, in every phase, as a civilian, the impostor and one who watches:
// each phase draws from the views alone, and the word shows only on a civilian's own screen until
// the round's result makes it public.
import type { GameSnapshot } from '@partydita/game-kit';
import { IMPOSTOR_PHASES, type ImpostorPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	contextOf,
	DANI,
	englishOf,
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
	game_over: t('podium.tie'),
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

	it('says a phase this version doesn’t know doesn’t show, and draws nothing of it', () => {
		const html = draw(snapshotOf('encore', { view: VIEWS.clues, own: PRIVATE.civilian() }));
		expect(html).toContain(t('unknown'));
		expect(html).not.toContain(WORD);
	});
});
