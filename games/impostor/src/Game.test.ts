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
	CLUES,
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

/** The `<div>` whose opening tag `opens` finds, whole, up to the tag that closes it, or nothing. */
function divOf(html: string, opens: RegExp): string {
	const start = html.search(opens);
	if (start < 0) return '';
	const tags = /<div[\s>]|<\/div>/g;
	tags.lastIndex = start + 1;
	let depth = 1;
	for (let tag = tags.exec(html); tag !== null; tag = tags.exec(html)) {
		depth += tag[0] === '</div>' ? -1 : 1;
		if (depth === 0) return html.slice(start, tag.index + tag[0].length);
	}
	return html.slice(start);
}

/**
 * A piece of the clues' foot, the field (`composer`) or whose turn it is (`theirs`), as drawn: shown,
 * its place kept unseen and out of reach, or not there.
 */
function pieceOf(html: string, piece: 'composer' | 'theirs'): 'shown' | 'kept' | 'none' {
	const drawn = divOf(html, new RegExp(`<div class="${piece}[\\s"]`));
	if (drawn === '') return 'none';
	const opening = /^<div[^>]*>/.exec(drawn)?.[0] ?? '';
	return / kept[\s"]/.test(opening) && /aria-hidden="true"/.test(opening) && /\sinert/.test(opening)
		? 'kept'
		: 'shown';
}

/** A guess's option of `word`, a button that can or can't be pressed, whatever it holds besides. */
const option = (word: string, disabled: boolean): RegExp =>
	new RegExp(
		`<button${disabled ? '[^>]*\\sdisabled' : '(?![^>]*\\sdisabled)'}[^>]*>(?:\\s|<[^>]+>)*${word}(?:\\s|<[^>]+>)*</button>`,
	);

/**
 * The lines the player's card keeps its place with, unseen, by their class: each one empty, so that
 * they hold nothing of the card but the height of its lines.
 */
function keptLinesOf(html: string): string[] {
	const kept =
		/<span class="room[^"]*" aria-hidden="true">((?:\s*<span class="[^"]*">[^<]*<\/span>)*)\s*<\/span>/.exec(
			html,
		)?.[1];
	return [...(kept ?? '').matchAll(/<span class="(\w+)[^"]*">([^<]*)<\/span>/g)].map(
		([, line, text]) => (text?.trim() === '' ? (line ?? '') : `${line} with "${text}"`),
	);
}

/** Each place the role's big card keeps unseen, whole, in the order drawn. */
function roomsOf(html: string): string[] {
	const rooms: string[] = [];
	const opens = /<span class="room[^"]*" aria-hidden="true">/g;
	for (let open = opens.exec(html); open !== null; open = opens.exec(html)) {
		const tags = /<span[\s>]|<\/span>/g;
		tags.lastIndex = open.index + open[0].length;
		let depth = 1;
		for (let tag = tags.exec(html); tag !== null && depth > 0; tag = tags.exec(html)) {
			depth += tag[0] === '</span>' ? -1 : 1;
			if (depth === 0) rooms.push(html.slice(open.index, tag.index + tag[0].length));
		}
	}
	return rooms;
}

/** The lines a kept place holds, by their class, in the order drawn. */
const linesOf = (room: string): string[] =>
	[...room.matchAll(/<span class="(label|word|hint|you|hide)[\s"]/g)].map(([, line]) => line ?? '');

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

	it('keeps the reminder as tall whichever face shows, for either role', () => {
		for (const phase of ['clues', 'discussion'] as const) {
			for (const own of [PRIVATE.civilian(), PRIVATE.impostor()]) {
				const down = draw(snapshotOf(phase, { view: hidden(phase), own }));
				expect(keptLinesOf(down), `${phase} ${own.role}`).toEqual(['label', 'word', 'hide']);
				const up = draw(snapshotOf(phase, { own }));
				expect(keptLinesOf(up), `${phase} ${own.role}`).toEqual(['label', 'word']);
			}
		}
	});

	it('keeps the role’s big card as tall for either role, whichever face shows', () => {
		for (const [view, hide] of [
			[hidden('role_reveal'), ['hide']],
			[VIEWS.role_reveal, []],
		] as const) {
			const draws = [PRIVATE.civilian(), PRIVATE.impostor(), PRIVATE.civilian(1)].map((own) =>
				roomsOf(draw(snapshotOf('role_reveal', { view, own }))),
			);
			const [civilian = []] = draws;
			expect(civilian.map(linesOf)).toEqual([
				['label', 'word', 'hint', ...hide],
				['you', 'hint', 'label', ...hide],
			]);
			for (const kept of draws) expect(kept).toEqual(civilian);
			for (const room of civilian) expect(room).not.toContain(WORD);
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
		expect(pieceOf(other, 'composer')).toBe('kept');
		expect(pieceOf(other, 'theirs')).toBe('shown');
		expect(other).toContain(t('clues.theirTurn', { name: 'Dani' }).replace('’', '’'));
		const mine = draw(snapshotOf('clues', { own: PRIVATE.civilian() }));
		expect(pieceOf(mine, 'composer')).toBe('shown');
		expect(mine).toContain(t('clues.field', { words: IMPOSTOR_CLUE_WORDS }));
		expect(mine).toContain(t('clues.autoSend').replace('’', '’'));
	});

	it('keeps the field, and the discussion’s buttons, out of what scrolls, at the screen’s foot', () => {
		const clues = draw(snapshotOf('clues', { own: PRIVATE.civilian() }));
		const discussion = draw(snapshotOf('discussion', { own: PRIVATE.civilian() }));
		for (const html of [clues, discussion])
			expect(divOf(html, /<div class="body[\s"]/)).not.toBe('');
		expect(divOf(clues, /<div class="body[\s"]/)).not.toContain('composer');
		expect(divOf(discussion, /<div class="body[\s"]/)).not.toContain('Ready to vote');
		expect(discussion).toContain('Ready to vote');
	});

	it('leaves them within what scrolls while the secret card shows, which sits over the foot', () => {
		for (const [phase, text] of [
			['clues', 'composer'],
			['discussion', 'Ready to vote'],
		] as const) {
			const room = { ...snapshotOf(phase, { own: PRIVATE.civilian() }), streamerMode: true };
			expect(divOf(draw(room), /<div class="body[\s"]/), phase).toContain(text);
		}
	});

	it('keeps the field’s place on anyone else’s turn, and whose turn it is on the player’s own, each unseen, so that nothing moves as the turn goes round', () => {
		const pieces = (view: object, extra: Parameters<typeof snapshotOf>[1] = {}) => {
			const html = draw(snapshotOf('clues', { view, own: PRIVATE.civilian(), ...extra }));
			return { composer: pieceOf(html, 'composer'), theirs: pieceOf(html, 'theirs') };
		};
		const danis = { ...VIEWS.clues, currentTurn: DANI, turn: 1 };
		expect(pieces(VIEWS.clues)).toEqual({ composer: 'shown', theirs: 'kept' });
		expect(pieces(danis)).toEqual({ composer: 'kept', theirs: 'shown' });
		// The field kept is the field, with every word it says, and nothing to type in or send.
		const kept = divOf(
			draw(snapshotOf('clues', { view: danis, own: PRIVATE.civilian() })),
			/<div class="composer[\s"]/,
		);
		for (const words of ['clues.yourTurn', 'clues.send', 'clues.autoSend'] as const) {
			expect(kept, words).toContain(t(words).replace('’', '’'));
		}
		expect(kept).toContain(t('clues.field', { words: IMPOSTOR_CLUE_WORDS }));
		// The host's skip keeps its place with whose turn it is, on the host's own turn too.
		const hosts = draw(snapshotOf('clues', { host: BETO, own: PRIVATE.civilian() }));
		expect(divOf(hosts, /<div class="theirs[\s"]/)).toContain(t('clues.skip'));
		// One who watches, and someone in the audience, never give one, and keep no place for it.
		const watching = draw(
			snapshotOf('clues', { view: danis, you: ZOE, watching: true, own: null }),
		);
		expect(pieceOf(watching, 'composer')).toBe('none');
		const audience = draw(
			snapshotOf('clues', { view: danis, you: AUDIENCE_SEAT, inAudience: true, own: null }),
		);
		expect(pieceOf(audience, 'composer')).toBe('none');
		expect(audience).toContain(t('clues.theirTurn', { name: 'Dani' }).replace('’', '’'));
	});

	it('says on a player’s card, while it has no clue, that they write one or wait for their turn, and on one with clues only through the ring and its words', () => {
		const html = draw(snapshotOf('clues', { own: PRIVATE.civilian() }));
		const waitOf = (name: string) =>
			new RegExp(
				`aria-label="${name}[^"]*"[^>]*>(?:(?!</div>)[\\s\\S])*?<span class="wait[^"]*"><span class="words[^"]*" aria-hidden="true">([^<]*)</span>`,
			).exec(html)?.[1];
		expect(waitOf(kit('kit.you', { name: 'Beto' }))).toBe(t('clues.writing'));
		// The second lap, Caro's turn with her first clue in: her card says it through its ring.
		const lap = draw(
			snapshotOf('clues', {
				view: { ...VIEWS.clues, clues: CLUES.slice(0, 4), turn: 4, lap: 2, currentTurn: CARO },
				own: PRIVATE.civilian(),
			}),
		);
		expect(lap).toContain(`aria-label="Caro, ${pointsOf(kit, 0)}, red, ${t('clues.writing')}"`);
		expect(lap).not.toContain(`>${t('clues.writing')}</span>`);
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

	it('gives anyone seated in a public room, which has no host, the ways past what’s over, and nothing that cuts anyone short', () => {
		const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		/** Beto's screen in `phase` of a public room, where the room says whether he may lead it. */
		const open = (phase: string, extra: Parameters<typeof snapshotOf>[1] = {}, mayLead = true) =>
			draw({ ...snapshotOf(phase, { host: null, ...extra }), mayLead });
		expect(open('round_result')).toContain(t('round.next'));
		const over = open('game_over');
		expect(over).toMatch(back);
		expect(over).not.toContain(kit('kit.endGame'));
		const clues = open('clues', {
			view: { ...VIEWS.clues, currentTurn: DANI },
			own: PRIVATE.civilian(),
		});
		expect(clues).not.toContain(t('clues.skip'));
		expect(clues).not.toContain(kit('kit.endGame'));
		expect(open('discussion')).not.toContain(t('discussion.voteNow'));
		// Nor to one who may not lead it, as a bot, or to one who watches.
		expect(open('round_result', {}, false)).not.toContain(t('round.next'));
		expect(open('game_over', {}, false)).not.toMatch(back);
		expect(open('round_result', { watching: true })).not.toContain(t('round.next'));
		expect(open('game_over', { watching: true })).not.toMatch(back);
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
		expect(html).toContain('--ranked-row: 46px;');
		expect(html).toContain('style="--ranked-one: 1;');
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
