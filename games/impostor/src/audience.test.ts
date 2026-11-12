// The Impostor drawn to HTML for someone in the audience, in English and Spanish, as the production
// client plays its seat: a detective, with no card, who waits through the role's reveal, the clues
// and the discussion, votes on the suspect, and guesses the word with the caught impostor; and, for
// everyone, the audience's vote under the vote's result and its word under the round's result, as
// the room and the view give them. Nothing of the word shows in the audience before the round's
// result makes it public, even where a private view came.
import {
	keptVote,
	type GameCrowd,
	type GameMemory,
	type GameSnapshot,
	type GameTranslate,
} from '@partydita/game-kit';
import { AUDIENCE_SEAT, type AudienceVote, type ImpostorPhase } from '@partydita/protocol';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	audienceOf,
	BETO,
	CARO,
	contextOf,
	DANI,
	kit,
	PRIVATE,
	seatedView,
	snapshotOf,
	translatorOf,
	VIEWS,
	WORD,
} from './fixtures';
import { audienceBallotOf } from './ballot';
import Game from './Game.svelte';
import { screenOf } from './screen';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = [
	['English', translatorOf(en)],
	['Spanish', translatorOf(es)],
] as const;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, t: GameTranslate<typeof en> = translatorOf(en)): string =>
	render(Game, { props: { context: contextOf(room, t) } }).body.replace(/<!--.*?-->/g, '');

/** A text as the HTML escapes it. */
const escaped = (text: string): string =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The room's audience, its last closed vote `last`. */
const crowdOf = (last: AudienceVote | null): GameCrowd => ({ count: 5, top: [], last });

/**
 * Each enabled button under the header, which holds everyone's points and the rules, by what it
 * says to a screen reader, in the order drawn.
 */
const pressable = (html: string): string[] =>
	[
		...html
			.slice(html.indexOf('</header>'))
			.matchAll(/<button(?![^>]*\sdisabled)([^>]*)>([\s\S]*?)<\/button>/g),
	].map(
		([, tag, inside]) =>
			/aria-label="([^"]*)"/.exec(tag ?? '')?.[1] ??
			(inside ?? '')
				.replace(/<[^>]+>/g, ' ')
				.replace(/\s+/g, ' ')
				.trim(),
	);

/** The players the vote's enabled choices name, in the order drawn. */
const choicesOf = (html: string): string[] =>
	[...html.matchAll(/<button(?![^>]*\sdisabled)[^>]*class="choice[^>]*aria-label="([^":]*)/g)].map(
		([, name]) => name ?? '',
	);

/** Where the round's word would show as someone's card: its words, and the word itself. */
const cardWords = (t: GameTranslate<typeof en>): string[] => [
	`>${WORD}<`,
	t('card.word'),
	t('card.impostor'),
	t('card.tapToSee'),
];

/** The phases the audience's seat sits through with nothing to vote on. */
const WAITING: readonly ImpostorPhase[] = ['role_reveal', 'clues', 'discussion'];

/** The phases before the round's result, where the word is still a secret. */
const SECRET: readonly ImpostorPhase[] = [
	'role_reveal',
	'clues',
	'discussion',
	'vote',
	'vote_result',
];

describe('the Impostor in the audience', () => {
	it('waits through the role’s reveal, the clues and the discussion, with nothing to press', () => {
		for (const [language, t] of LANGUAGES) {
			for (const phase of WAITING) {
				const html = draw(audienceOf(phase), t);
				expect(html, `${language} ${phase}`).toMatch(
					new RegExp(`class="wait[^"]*"[\\s\\S]*?${escaped(t('audience.detective'))}`),
				);
				for (const words of cardWords(t)) expect(html, `${language} ${phase}`).not.toContain(words);
				expect(pressable(html), `${language} ${phase}`).toEqual([]);
			}
		}
	});

	it('shows the wait line in the card’s place, over the clues and the discussion', () => {
		const t = translatorOf(en);
		const clues = draw(audienceOf('clues'), t);
		expect(clues.indexOf(t('audience.detective'))).toBeLessThan(
			clues.indexOf(t('clues.lap', { lap: 1, laps: 2 })),
		);
		expect(clues).toContain(t('clues.theirTurn', { name: 'Beto' }));
		const discussion = draw(audienceOf('discussion'), t);
		expect(discussion.indexOf(t('audience.detective'))).toBeLessThan(
			discussion.indexOf(t('discussion.startsIn')),
		);
		expect(discussion).not.toContain(t('discussion.who'));
		expect(discussion).toContain(t('discussion.suspicions', { count: 2 }));
	});

	it('votes as a player does, for any seated player, and may change it until it closes', () => {
		for (const [language, t] of LANGUAGES) {
			const html = draw(audienceOf('vote'), t);
			expect(html, language).toContain(t('vote.title'));
			expect(choicesOf(html), language).toEqual(['Ana', 'Beto', 'Caro', 'Dani']);
			expect(html, language).toContain(t('vote.changeable'));
			expect(html, language).not.toContain(t('watching'));
		}
	});

	it('votes in a runoff only among the tied', () => {
		const view = { ...seatedView('impostor_guess'), runoff: true, candidates: [ANA, DANI] };
		const html = draw(audienceOf('vote', { view }));
		expect(choicesOf(html)).toEqual(['Ana', 'Dani']);
	});

	it('counts the votes of those at the table alone, never the audience’s seat', () => {
		const t = translatorOf(en);
		const view = { ...seatedView('vote'), voted: [ANA, CARO, AUDIENCE_SEAT] };
		for (const room of [audienceOf('vote', { view }), snapshotOf('vote', { view })]) {
			expect(draw(room, t)).toContain(t('vote.count', { voted: 2, total: 4 }));
		}
	});

	it('guesses the word with the caught impostor, over the options, those tried dimmed', () => {
		for (const [language, t] of LANGUAGES) {
			const html = draw(audienceOf('impostor_guess'), t);
			expect(html, language).toContain(escaped(t('audience.guess')));
			expect(html, language).not.toContain(t('guess.theirs', { name: 'Dani' }));
			expect(html, language).not.toContain(t('guess.oneTry'));
			expect(pressable(html), language).toEqual([WORD, 'plum', 'kiwi']);
			expect(html, language).toMatch(
				/<button[^>]*\sdisabled[^>]*>(?:\s|<[^>]+>)*pear(?:\s|<[^>]+>)*<\/button>/,
			);
		}
	});

	it('leaves the options dimmed for a member who isn’t the caught impostor, as before', () => {
		const html = draw(snapshotOf('impostor_guess', { view: seatedView('impostor_guess') }));
		expect(pressable(html)).toEqual([]);
	});

	it('watches until the view seats the audience, with nothing to press for the game', () => {
		for (const [language, t] of LANGUAGES) {
			for (const phase of ['role_reveal', 'clues', 'vote'] as const) {
				const html = draw(audienceOf(phase, { view: VIEWS[phase] }), t);
				expect(html, `${language} ${phase}`).toContain(escaped(t('watching')));
				expect(html, `${language} ${phase}`).not.toContain(t('audience.detective'));
				expect(pressable(html), `${language} ${phase}`).toEqual([]);
			}
		}
	});

	it('shows nothing of the word before the round’s result, even where a private view came', () => {
		for (const [language, t] of LANGUAGES) {
			for (const phase of SECRET) {
				const html = draw(audienceOf(phase, { own: PRIVATE.civilian(2, DANI) }), t);
				for (const words of cardWords(t)) expect(html, `${language} ${phase}`).not.toContain(words);
			}
		}
	});

	it('plays alike as a round of a match', () => {
		const t = translatorOf(en);
		const round = (phase: ImpostorPhase): GameSnapshot => ({ ...audienceOf(phase), asRound: true });
		expect(draw(round('clues'), t)).toContain(t('audience.detective'));
		expect(choicesOf(draw(round('vote'), t))).toEqual(['Ana', 'Beto', 'Caro', 'Dani']);
		expect(draw(round('impostor_guess'), t)).toContain(escaped(t('audience.guess')));
	});

	it('ranks the audience’s seat in the scores alone, named as theirs, with its crowd', () => {
		const html = draw(audienceOf('round_result'));
		expect(html).toContain(kit('kit.you', { name: kit('scoreboard.audience') }));
		expect(html).toMatch(/class="ranked[\s\S]*class="crowd/);
	});
});

describe('the audience’s lines, for everyone', () => {
	/** The first ballot, tied, with the audience's seat voting for Dani. */
	const tied = {
		...seatedView('vote_result'),
		reveal: {
			...(VIEWS.vote_result as { reveal: { votes: object } }).reveal,
			votes: {
				...(VIEWS.vote_result as { reveal: { votes: object } }).reveal.votes,
				[AUDIENCE_SEAT]: DANI,
			},
		},
	};

	/** The vote's result, as Beto and as someone in the audience see it, with `last`. */
	const results = (last: AudienceVote | null, view: object = tied): GameSnapshot[] => [
		snapshotOf('vote_result', { view, crowd: crowdOf(last) }),
		audienceOf('vote_result', { view, crowd: crowdOf(last) }),
	];

	it('shows the audience’s pick under the vote’s result, by the seated player it named', () => {
		const last = { game: 'impostor', key: 'v2', counts: [1, 0, 0, 3], value: 3 };
		for (const room of results(last)) {
			const html = draw(room);
			expect(html).toMatch(
				new RegExp(
					`class="line[^"]*"[\\s\\S]*?${kit('kit.audienceLine', { option: 'Dani', percent: 75 })}`,
				),
			);
			expect(html.indexOf('class="ballots')).toBeLessThan(html.indexOf('class="line'));
		}
	});

	it('names a runoff’s pick among its candidates, under its own key', () => {
		const runoff = {
			...seatedView('impostor_guess'),
			reveal: { ...(VIEWS.impostor_guess as { reveal: object }).reveal, runoff: true },
		};
		const last = { game: 'impostor', key: 'v2r', counts: [1, 2], value: 1 };
		for (const room of results(last, runoff)) {
			const html = draw({ ...room, phase: 'vote_result' });
			expect(html).toContain(kit('kit.audienceLine', { option: 'Dani', percent: 67 }));
		}
	});

	it('shows nothing for another ballot’s vote, another game’s, or one the room holds back', () => {
		const others = [
			{ game: 'impostor', key: 'v1', counts: [1, 0, 0, 3], value: 3 },
			{ game: 'impostor', key: 'v2r', counts: [1, 0, 0, 3], value: 3 },
			{ game: 'rate', key: 'v2', counts: [1, 0, 0, 3], value: 3 },
			null,
		];
		for (const last of others) {
			for (const room of results(last)) expect(draw(room)).not.toContain('kit.audienceLine');
		}
	});

	it('names the audience’s ballot among everyone’s, with its crowd', () => {
		const t = translatorOf(en);
		const html = draw(snapshotOf('vote_result', { view: tied }), t);
		expect(html).toContain(
			`aria-label="${t('result.votedFor', { voter: kit('scoreboard.audience'), target: 'Dani' })}"`,
		);
		expect(html).toMatch(/class="ballots[\s\S]*class="crowd/);
	});

	it('shows the audience’s word under the round’s result, where the view gives it', () => {
		const view = {
			...seatedView('round_result'),
			result: { ...(VIEWS.round_result as { result: object }).result, audienceGuess: 'plum' },
		};
		const last = { game: 'impostor', key: 'g2', counts: [0, 1, 3, 0], value: 2 };
		for (const room of [
			snapshotOf('round_result', { view, crowd: crowdOf(last) }),
			audienceOf('round_result', { view, crowd: crowdOf(last) }),
		]) {
			const html = draw(room);
			expect(html).toContain(kit('kit.audienceLine', { option: 'plum', percent: 75 }));
			expect(html.indexOf(`>${WORD}<`)).toBeLessThan(html.indexOf('class="line'));
		}
	});

	it('shows no word of the audience’s where the view gives none, or the room holds it back', () => {
		const last = { game: 'impostor', key: 'g2', counts: [0, 1, 3, 0], value: 2 };
		const without = snapshotOf('round_result', {
			view: seatedView('round_result'),
			crowd: crowdOf(last),
		});
		expect(draw(without)).not.toContain('kit.audienceLine');
		const view = {
			...seatedView('round_result'),
			result: { ...(VIEWS.round_result as { result: object }).result, audienceGuess: 'plum' },
		};
		expect(draw(snapshotOf('round_result', { view, crowd: crowdOf(null) }))).not.toContain(
			'kit.audienceLine',
		);
	});
});

// Beto's own screen keeps what a member has, the audience or not.
describe('a member’s screen, with the audience seated', () => {
	it('keeps their card and their vote', () => {
		const t = translatorOf(en);
		expect(
			draw(snapshotOf('clues', { view: seatedView('clues'), own: PRIVATE.civilian() }), t),
		).toContain(WORD);
		const vote = draw(snapshotOf('vote', { view: seatedView('vote'), own: PRIVATE.civilian() }), t);
		expect(choicesOf(vote)).toEqual(['Ana', 'Caro', 'Dani']);
		expect(vote).not.toContain(t('audience.detective'));
		expect(
			draw(
				snapshotOf('impostor_guess', {
					you: DANI,
					view: seatedView('impostor_guess'),
					own: PRIVATE.impostor(),
				}),
				t,
			),
		).toContain(t('guess.yours'));
		expect(BETO).not.toBe(AUDIENCE_SEAT);
	});
});

/** What the header's points chip reads. */
const chipOf = (html: string): string =>
	(/<span class="label[^"]*">([\s\S]*?)<\/span>\s*<\/button>/.exec(html)?.[1] ?? '')
		.replace(/<[^>]+>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();

describe('the header’s points chip, in the audience', () => {
	it('reads “Points” until the seat scores, then the seat’s total', () => {
		const t = translatorOf(en);
		const { scores } = VIEWS.discussion as { readonly scores: Readonly<Record<string, number>> };
		// Watching until the view seats it, then seated with none scored yet.
		const none = { ...VIEWS.discussion, scores: { ...scores, [AUDIENCE_SEAT]: 0 } };
		for (const room of [
			audienceOf('discussion', { view: VIEWS.discussion }),
			audienceOf('discussion', { view: none }),
		]) {
			expect(chipOf(draw(room, t))).toBe(kit('kit.scores'));
		}
		const scored = { ...VIEWS.discussion, scores: { ...scores, [AUDIENCE_SEAT]: 3 } };
		expect(chipOf(draw(audienceOf('discussion', { view: scored }), t))).toBe(
			kit('kit.points', { count: 3 }),
		);
	});
});

describe('the audience’s vote, kept on the device', () => {
	/** A memory that keeps what it's given, as a device's storage. */
	function memoryOf(): GameMemory & { readonly held: Map<string, string> } {
		const held = new Map<string, string>();
		return { held, get: (key) => held.get(key), set: (key, value) => void held.set(key, value) };
	}

	/** The vote's screen as someone in the audience gets it after a reload, the device's `memory`. */
	const reloaded = (room: GameSnapshot, memory: GameMemory): string =>
		render(Game, {
			props: { context: contextOf(room, translatorOf(en), undefined, memory) },
		}).body.replace(/<!--.*?-->/g, '');

	/** Whom the vote's choices show as picked. */
	const pickedOf = (html: string): string[] =>
		[...html.matchAll(/<button[^>]*aria-pressed="true"[^>]*aria-label="([^":]*)/g)].map(
			([, name]) => name ?? '',
		);

	it('shows the vote the device kept on the ballot as the player’s, after a reload', () => {
		const room = audienceOf('vote');
		const ballot = audienceBallotOf(screenOf(room));
		expect(ballot).not.toBeNull();
		const memory = memoryOf();
		keptVote(memory).keep(ballot!, DANI);
		expect(pickedOf(reloaded(room, memory))).toEqual(['Dani']);
	});

	it('shows none kept on another ballot, nor one for no one on it', () => {
		const room = audienceOf('vote');
		const memory = memoryOf();
		const kept = keptVote(memory);
		kept.keep({ game: 'impostor', key: 'another ballot' }, DANI);
		expect(pickedOf(reloaded(room, memory))).toEqual([]);
		kept.keep(audienceBallotOf(screenOf(room))!, 'p-gone');
		expect(pickedOf(reloaded(room, memory))).toEqual([]);
	});

	it('keeps none for a member of the room, whose own view says their vote', () => {
		const memory = memoryOf();
		const room = snapshotOf('vote', { view: seatedView('vote'), own: PRIVATE.civilian() });
		expect(audienceBallotOf(screenOf(room))).toBeNull();
		keptVote(memory).keep({ game: 'impostor', key: 'any' }, DANI);
		expect(pickedOf(reloaded(room, memory))).toEqual([]);
	});
});
