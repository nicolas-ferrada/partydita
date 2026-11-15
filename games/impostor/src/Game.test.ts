// The game's screen drawn to HTML, in every phase, as a civilian, the impostor and one who watches,
// as the production client lays it out: each phase draws from the views alone, the word shows only
// on a civilian's own screen until the round's result makes it public, and the points are the
// server's, as they are.
import { pointsOf, type GameSnapshot } from '@partydita/game-kit';
import {
	AUDIENCE_SEAT,
	IMPOSTOR_CLUE_WORDS,
	IMPOSTOR_PHASES,
	type ImpostorPhase,
} from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	CARO,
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

/** The words a list's rows say, each row's text apart by single spaces. */
function rowsOf(html: string, list: string): string[] {
	const found = new RegExp(`<(?:ol|ul) class="${list}[^"]*"[^>]*>([\\s\\S]*?)</(?:ol|ul)>`).exec(
		html,
	)?.[1];
	return [...(found ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map(([, row]) => {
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

/** A guess's option of `word`, a button that can or can't be pressed, whatever it holds besides. */
const option = (word: string, disabled: boolean): RegExp =>
	new RegExp(
		`<button${disabled ? '[^>]*\\sdisabled' : '(?![^>]*\\sdisabled)'}[^>]*>(?:\\s|<[^>]+>)*${word}(?:\\s|<[^>]+>)*</button>`,
	);

/** The view of `phase` with the word card hidden until tapped, as the options may say. */
const hidden = (phase: ImpostorPhase): object => ({
	...VIEWS[phase],
	options: { hideWord: 'on', rounds: 3, region: '', timeScale: 1 },
});

/** Each phase's title in the header. */
const TITLES: { readonly [Phase in ImpostorPhase]: string } = {
	role_reveal: t('phase.role_reveal'),
	clues: t('phase.clues'),
	discussion: t('phase.discussion'),
	vote: t('phase.vote'),
	vote_result: t('phase.vote_result'),
	impostor_guess: t('phase.impostor_guess'),
	round_result: t('phase.round_result'),
	game_over: t('phase.game_over'),
};

/** Each phase, by a text only it shows to Beto, who plays it and doesn't host. */
const SAYS: { readonly [Phase in ImpostorPhase]: string } = {
	role_reveal: t('reveal.gotIt'),
	clues: t('clues.yourTurn'),
	discussion: t('discussion.ready', { ready: 1, total: 4 }),
	vote: t('vote.title'),
	vote_result: t('result.tie'),
	impostor_guess: t('guess.theirs', { name: 'Dani' }),
	round_result: t('round.caughtMissed', { guess: 'pear' }),
	game_over: t('over.wonMany', { names: 'Ana and Caro' }),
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
	it('draws each phase from its views, under its title, the round and the category', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const own = SEATED_PHASES.includes(phase) ? PRIVATE.civilian() : null;
			const html = draw(snapshotOf(phase, { own }));
			expect(html, phase).toContain(SAYS[phase]);
			expect(html, phase).toContain(`>${TITLES[phase]}</h2>`);
			expect(html, phase).toContain(t('round', { round: phase === 'game_over' ? 3 : 2, total: 3 }));
			expect(html, phase).toContain('Fruits &amp; vegetables');
		}
	});

	it('titles the runoff as one', () => {
		const html = draw(snapshotOf('vote', { view: VIEWS.impostor_guess, own: PRIVATE.civilian() }));
		expect(html).toContain(`>${t('phase.runoff')}</h2>`);
		expect(html).toContain(t('vote.runoff', { names: 'Ana and Dani' }));
	});

	it('shows a civilian their word where their card shows', () => {
		for (const phase of ['role_reveal', 'clues', 'discussion'] as const) {
			expect(draw(snapshotOf(phase, { own: PRIVATE.civilian() })), phase).toContain(WORD);
		}
	});

	it('shows no card in the vote, as the production client', () => {
		const html = draw(snapshotOf('vote', { own: PRIVATE.civilian() }));
		expect(html).not.toContain(WORD);
		expect(html).not.toContain(t('card.word'));
	});

	it('keeps the card face down until tapped where the options hide it', () => {
		for (const phase of ['role_reveal', 'clues', 'discussion'] as const) {
			const html = draw(snapshotOf(phase, { view: hidden(phase), own: PRIVATE.civilian() }));
			expect(html, phase).not.toContain(WORD);
			expect(html, phase).toContain(t('card.tapToSee'));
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
		const impostor = draw(snapshotOf('role_reveal', { own: PRIVATE.impostor() }));
		expect(impostor).toContain(t('card.impostor'));
		expect(impostor).toContain(
			t('card.category', { name: 'Fruits & vegetables' }).replace('&', '&amp;'),
		);
	});

	it('never shows a word that lags from the round before', () => {
		const html = draw(snapshotOf('role_reveal', { own: PRIVATE.civilian(1) }));
		expect(html).not.toContain(WORD);
		expect(html).toContain(t('card.tapToSee'));
	});

	it('keeps "Got it" once said, dimmed, over how many are ready', () => {
		const said = { ...VIEWS.role_reveal, acks: [ANA, BETO] };
		const html = draw(snapshotOf('role_reveal', { view: said, own: PRIVATE.civilian() }));
		expect(html).toMatch(new RegExp(`<button[^>]*disabled[^>]*>\\s*${t('reveal.gotIt')}`));
		expect(html).toContain(t('reveal.ready', { ready: 2, total: 4 }));
	});

	it('tells one who watches they’ll play the next round, with nothing to press for the game', () => {
		for (const phase of ['role_reveal', 'clues', 'discussion', 'vote'] as const) {
			const html = draw(snapshotOf(phase, { you: ZOE, watching: true, own: null }));
			expect(html, phase).toContain(t('watching').replace(/’/g, '’'));
			expect(html, phase).not.toContain(t('reveal.gotIt'));
			expect(html, phase).not.toContain(t('clues.send'));
			expect(html, phase).not.toContain('Ready to vote');
		}
	});

	it('lists every player in the room’s order, their clues at each row’s end, whose turn it is ringed', () => {
		const html = draw(snapshotOf('clues', { own: PRIVATE.civilian() }));
		expect(rowsOf(html, 'rows')).toEqual(['Ana', kit('kit.you', { name: 'Beto' }), 'Caro', 'Dani']);
		// Each row says its points and its clues once, as a whole, and shows the clues inline.
		expect(html).toContain(`aria-label="Ana, ${pointsOf(kit, 1)}, no clue"`);
		expect(html).toContain(`aria-label="Caro, ${pointsOf(kit, 0)}, red"`);
		expect(html).toMatch(/class="clue missed[^"]*"[^>]*>\s*no clue/);
		expect(html).toContain(t('clues.lap', { lap: 1, laps: 2 }));
		// Beto's turn, and his row alone, which says he's writing.
		const turns = [...html.matchAll(/class="row turn[^"]*"[^>]*aria-label="([^",]*)/g)];
		expect(turns.map(([, name]) => name)).toEqual([kit('kit.you', { name: 'Beto' })]);
		expect(html).toContain(
			`aria-label="${kit('kit.you', { name: 'Beto' })}, ${pointsOf(kit, 2)}, ${t('clues.writing')}"`,
		);
	});

	it('says, of each one with no clue yet, that they wait for their turn, and their points', () => {
		const first = { ...VIEWS.clues, clues: [], turn: 0, currentTurn: CARO };
		const html = draw(snapshotOf('clues', { view: first, own: PRIVATE.civilian() }));
		expect(html).toContain(`aria-label="Caro, ${pointsOf(kit, 0)}, ${t('clues.writing')}"`);
		expect(html).toContain(`aria-label="Ana, ${pointsOf(kit, 1)}, ${t('clues.waiting')}"`);
		expect(html).toContain(`>${pointsOf(kit, 1)}</span>`);
		// As a round of a match, whose banner holds the points, the rows show none.
		const round = draw({ ...snapshotOf('clues', { view: first }), asRound: true });
		expect(round).toContain(`aria-label="Ana, ${t('clues.waiting')}"`);
		expect(round).not.toContain(`>${pointsOf(kit, 1)}</span>`);
	});

	it('shows the clue’s field only on the player’s own turn, with the words a clue takes', () => {
		const theirs = { ...VIEWS.clues, currentTurn: DANI, turn: 1 };
		const other = draw(snapshotOf('clues', { view: theirs, own: PRIVATE.civilian() }));
		expect(other).not.toContain(t('clues.send'));
		expect(other).toContain(t('clues.theirTurn', { name: 'Dani' }).replace('’', '’'));
		const mine = draw(snapshotOf('clues', { own: PRIVATE.civilian() }));
		expect(mine).toContain(t('clues.field', { words: IMPOSTOR_CLUE_WORDS }));
		expect(mine).toContain(t('clues.autoSend').replace('’', '’'));
	});

	it('counts how many point at each player in the discussion, never who', () => {
		const html = draw(snapshotOf('discussion', { own: PRIVATE.civilian() }));
		expect(html).toContain(t('discussion.suspicions', { count: 2 }));
		expect(html).not.toContain('Suspected');
		expect(html).toContain(t('discussion.startsIn'));
	});

	it('offers a big choice for each player but the player, with their clues and who voted', () => {
		const html = draw(snapshotOf('vote', { own: PRIVATE.civilian() }));
		expect(html).toContain(`aria-label="Ana: no clue, ${t('vote.voted')}"`);
		expect(html).toContain(`aria-label="Caro: red, ${t('vote.voted')}"`);
		expect(html).toContain('aria-label="Dani: crunchy"');
		expect(html).not.toContain('aria-label="Beto');
		expect(html).toContain(t('vote.count', { voted: 2, total: 4 }));
		expect(html).toContain(t('vote.changeable'));
	});

	it('falls every ballot in as who voted for whom, with no count of votes', () => {
		const html = draw(snapshotOf('vote_result', { own: PRIVATE.civilian() }));
		expect(html).toContain(
			`aria-label="${t('result.votedFor', { voter: 'Ana', target: 'Dani' })}"`,
		);
		expect(html).not.toContain('Votes:');
		expect(html).toContain(t('vote.runoff', { names: 'Ana and Dani' }));
	});

	it('shows the verdict at once on a screen that came in on the result', () => {
		const caught = {
			...VIEWS.vote_result,
			reveal: {
				...(VIEWS.vote_result as { reveal: object }).reveal,
				accusedId: DANI,
				tiedIds: [],
				accusedIsImpostor: true,
			},
		};
		const html = draw(snapshotOf('vote_result', { view: caught, own: PRIVATE.civilian() }));
		expect(html).toContain(t('result.accused', { name: 'Dani' }));
		expect(html).toContain(t('result.impostor'));
	});

	it('gives the caught impostor the options to pick from, and everyone else dimmed ones', () => {
		const view = VIEWS.impostor_guess;
		const caught = draw(snapshotOf('impostor_guess', { you: DANI, view, own: PRIVATE.impostor() }));
		expect(caught).toContain(t('guess.yours'));
		expect(caught).toContain(t('guess.oneTry'));
		expect(caught).toMatch(option('plum', false));
		expect(caught).toMatch(option('pear', true));
		const other = draw(snapshotOf('impostor_guess', { view, own: PRIVATE.civilian() }));
		expect(other).toMatch(option('plum', true));
		expect(other).not.toContain(t('guess.oneTry'));
	});

	it('gives the host their controls, with no question but the game’s end, and nobody else', () => {
		const host = draw(
			snapshotOf('clues', {
				host: BETO,
				view: { ...VIEWS.clues, currentTurn: DANI },
				own: PRIVATE.civilian(),
			}),
		);
		expect(host).toContain(kit('kit.endGame'));
		expect(host).toContain(t('clues.skip'));
		const other = draw(snapshotOf('clues', { host: ANA, own: PRIVATE.civilian() }));
		expect(other).not.toContain(kit('kit.endGame'));
		expect(other).not.toContain(t('clues.skip'));
		expect(draw(snapshotOf('discussion', { host: BETO }))).toContain(t('discussion.voteNow'));
		expect(draw(snapshotOf('round_result', { host: BETO }))).toContain(t('round.next'));
		const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		expect(draw(snapshotOf('game_over', { host: BETO }))).toMatch(back);
		expect(draw(snapshotOf('game_over', { host: ANA }))).not.toMatch(back);
	});

	it('gives a host who only watches, as one who came in mid-game, none of them but the game’s end', () => {
		const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		// Zoe came in mid-game: the room says she watches, and the view seats her nowhere.
		for (const watcher of [{ you: BETO, watching: true }, { you: ZOE }]) {
			const host = { host: watcher.you, ...watcher };
			const clues = draw(
				snapshotOf('clues', { ...host, view: { ...VIEWS.clues, currentTurn: DANI } }),
			);
			expect(clues).not.toContain(t('clues.skip'));
			expect(clues).toContain(kit('kit.endGame'));
			expect(draw(snapshotOf('discussion', host))).not.toContain(t('discussion.voteNow'));
			expect(draw(snapshotOf('round_result', host))).not.toContain(t('round.next'));
			const over = draw(snapshotOf('game_over', host));
			expect(over).not.toMatch(back);
			expect(over).toContain(kit('kit.endGame'));
		}
	});

	it('holds what the player could press while the room opens again, under its banner', () => {
		const html = draw(snapshotOf('role_reveal', { live: false, own: PRIVATE.civilian() }));
		expect(html).toContain(kit('kit.reconnecting'));
		expect(html).toMatch(new RegExp(`<button[^>]*disabled[^>]*>\\s*${t('reveal.gotIt')}`));
	});

	it('shows the round’s result: how it went, the word, the impostor, and everyone ranked', () => {
		const view = {
			...VIEWS.round_result,
			scores: { [ANA]: 3, [BETO]: 4, [CARO]: 2, [DANI]: 0 },
		};
		const html = draw(snapshotOf('round_result', { view }));
		expect(html).toContain(WORD);
		expect(html).toContain(t('round.impostorWas', { name: 'Dani' }));
		// Drawn as they stood before the round, which the ranking moves from as it shows, in the
		// room's order, each moved to its place.
		expect(rowsOf(html, 'ranked')).toEqual([
			`Ana no clue ${kit('kit.gained', { points: 2 })} ${kit('kit.point')}`,
			`${kit('kit.you', { name: 'Beto' })} pie filling ${kit('kit.gained', { points: 2 })} ${kit('kit.points', { count: 2 })}`,
			`Caro red ${kit('kit.gained', { points: 2 })} ${kit('kit.points', { count: 0 })}`,
			`Dani crunchy ${kit('kit.points', { count: 0 })}`,
		]);
		expect(html).toContain('style="height: 46px; transform: translateY(46px);"');
	});

	it('shows the podium, the winners the server names and everyone’s place', () => {
		const view = {
			...VIEWS.game_over,
			scores: { [ANA]: 5, [BETO]: 4, [DANI]: 2, 'p-gone': 6, [AUDIENCE_SEAT]: 1 },
			winners: [ANA],
		};
		const html = draw(snapshotOf('game_over', { view }));
		expect(html).toContain(t('over.won', { names: 'Ana' }));
		expect(rowsOf(html, 'rows')).toEqual([
			`1. Ana ${kit('kit.points', { count: 5 })}`,
			`2. ${kit('kit.you', { name: 'Beto' })} ${kit('kit.points', { count: 4 })}`,
			`3. Dani ${kit('kit.points', { count: 2 })}`,
			`4. ${kit('scoreboard.audience')} ${kit('kit.point')}`,
			`5. Caro ${kit('kit.points', { count: 0 })}`,
		]);
		expect(html).toContain(kit('kit.lobbyIn', { seconds: 60 }));
	});

	it('names everyone tied at the top, as the server does', () => {
		const html = draw(snapshotOf('game_over'));
		expect(html).toContain(t('over.wonMany', { names: 'Ana and Caro' }));
	});

	it('says a game ended for too few players, over the podium of whoever scored, with no “Share”', () => {
		const view = { ...VIEWS.game_over, endReason: 'not_enough_players' };
		const html = render(Game, {
			props: { context: { ...contextOf(snapshotOf('game_over', { view }), t), share() {} } },
		}).body;
		expect(html).toContain(kit('kit.notEnough'));
		expect(html).not.toContain(t('over.wonMany', { names: 'Ana and Caro' }));
		expect(html).toContain('class="podium');
		expect(html).not.toContain(kit('share.share'));
	});

	it('offers everyone’s points from the header’s chip in every phase', () => {
		for (const phase of IMPOSTOR_PHASES) {
			const html = draw(snapshotOf(phase, { own: PRIVATE.civilian() }));
			expect(html, phase).toMatch(/class="chip[^"]*"[^>]*aria-haspopup="dialog"/);
			const watching = draw(snapshotOf(phase, { you: ZOE, watching: true, own: null }));
			expect(watching, phase).toContain(kit('kit.scores'));
		}
	});

	it('says a phase this version doesn’t know doesn’t show, and draws nothing of it', () => {
		const html = draw(snapshotOf('encore', { view: VIEWS.clues, own: PRIVATE.civilian() }));
		expect(html).toContain(t('unknown').replace(/’/g, '’'));
		expect(html).not.toContain(WORD);
	});
});

describe('the audience’s top', () => {
	const TOP = [{ id: 'p-zoe', name: 'Zoe', points: 120 }];
	/** The game's end, with the room's audience whose top is `top`. */
	const withTop = (top: typeof TOP): GameSnapshot => ({
		...snapshotOf('game_over'),
		crowd: { count: 2, top, last: null },
	});

	it('shows under the game’s end where it has anyone, after the ranking', () => {
		const html = draw(withTop(TOP));
		expect(html).toMatch(/<div class="audience[^"]*">[\s\S]*?>Zoe<[\s\S]*?>120</);
		expect(html.indexOf('class="rows')).toBeLessThan(html.indexOf('class="audience'));
	});

	it('shows nothing where it has nobody, or where the screen knows nothing of the audience', () => {
		expect(draw(withTop([]))).not.toContain('class="audience');
		expect(draw(snapshotOf('game_over'))).not.toContain('class="audience');
	});
});
