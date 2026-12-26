// The Zapping's screen drawn to HTML, in every phase, in English and Spanish, as one who plays, the
// host and one who watches, as the production client frames it: the match's banner over every phase
// but the podium, and the podium's own header.
import type { GameSnapshot, GameTranslate, OtherGames } from '@partydita/game-kit';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import {
	ANA,
	BETO,
	contextOf,
	DEADLINE,
	gamesOf,
	kit,
	snapshotOf,
	translatorOf,
	VIEWS,
	ZOE,
	type FixturePhase,
} from './fixtures';
import Game from './Game.svelte';
import SkipDialog from './parts/SkipDialog.svelte';
import { en } from './texts/en';
import { es } from './texts/es';

const LANGUAGES = { en, es } as const;
type Language = keyof typeof LANGUAGES;

/** The screen's HTML, without the markers Svelte leaves for hydration. */
const draw = (room: GameSnapshot, language: Language = 'en', games?: OtherGames): string =>
	render(Game, {
		props: {
			context: contextOf(room, translatorOf(LANGUAGES[language]), {
				games: games ?? gamesOf(language),
			}),
		},
	}).body.replace(/<!--.*?-->/g, '');

/** The banner's words, or the header's title, as they read. */
const titleOf = (html: string): string =>
	(/<h2 class="(?:label|title)[^"]*">([\s\S]*?)<\/h2>/.exec(html)?.[1] ?? '').trim();

/** Whether the banner draws. */
const hasBanner = (html: string): boolean => html.includes('class="banner');

/** What the points chip reads. */
const chipOf = (html: string): string | undefined =>
	/<button[^>]*class="chip[^"]*"[\s\S]*?<span class="label[^"]*">([^<]*)<\/span>/.exec(html)?.[1];

/** The timer's seconds as it shows them, and whether they're urgent. */
function timerOf(html: string): { seconds: string; urgent: boolean } | null {
	const timer = /<span class="([^"]*)" role="timer"[^>]*aria-label="kit\.secondsLeft (\d+)"/.exec(
		html,
	);
	if (timer === null) return null;
	return { seconds: timer[2] ?? '', urgent: /\burgent\b/.test(timer[1] ?? '') };
}

const PHASES = ['spin', 'round', 'standings'] as const satisfies readonly FixturePhase[];

describe('the banner', () => {
	it('names the round between rounds, and the round’s game in a round, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf(LANGUAGES[language]);
			const round = t('round', { n: 2, total: 5 });
			expect(titleOf(draw(snapshotOf('spin'), language)), language).toBe(round);
			expect(titleOf(draw(snapshotOf('standings'), language)), language).toBe(round);
			expect(titleOf(draw(snapshotOf('round'), language)), language).toBe(
				t('gameRound', { game: gamesOf(language).name('quiz') ?? '', round }),
			);
		}
	});

	it('names a round of a game this version doesn’t have "a game", in each language', () => {
		const newer = {
			...VIEWS.round,
			current: { ...VIEWS.round.current, game: 'a_newer_game' },
		};
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf(LANGUAGES[language]);
			const html = draw(
				snapshotOf('round', { view: newer, roomPhase: 'a_newer_game:question' }),
				language,
			);
			expect(titleOf(html), language).toBe(
				t('gameRound', { game: t('unknownGame'), round: t('round', { n: 2, total: 5 }) }),
			);
		}
	});

	it('marks a round that counts double, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			for (const phase of PHASES) {
				const view = { ...VIEWS[phase], double: true };
				expect(draw(snapshotOf(phase, { view }), language)).toContain(
					`>${LANGUAGES[language].double}</span>`,
				);
				expect(draw(snapshotOf(phase), language)).not.toContain('class="double');
			}
		}
	});

	it('shows the player’s match points as the production client words them', () => {
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf(LANGUAGES[language]);
			for (const phase of PHASES) {
				expect(chipOf(draw(snapshotOf(phase), language)), `${language} ${phase}`).toBe(
					t('points', { count: VIEWS[phase].scores[BETO] }),
				);
			}
		}
	});

	it('gives one who isn’t in the match “Points” for a total', () => {
		for (const phase of PHASES) {
			expect(chipOf(draw(snapshotOf(phase, { you: ZOE }))), phase).toBe(kit('kit.scores'));
		}
	});

	it('counts down between rounds, never urgent, and not in a round', () => {
		for (const phase of ['spin', 'standings'] as const) {
			expect(timerOf(draw(snapshotOf(phase))), phase).toEqual({
				seconds: String(DEADLINE / 1000),
				urgent: false,
			});
			expect(timerOf(draw(snapshotOf(phase, { deadline: 2_000 }))), phase).toEqual({
				seconds: '2',
				urgent: false,
			});
		}
		expect(timerOf(draw(snapshotOf('round')))).toBeNull();
	});

	it('has the rules between rounds, but where the host’s skip shows, and never in a round', () => {
		const rules = `aria-label="${kit('kit.rules')}"`;
		expect(draw(snapshotOf('spin'))).toContain(rules);
		expect(draw(snapshotOf('standings'))).toContain(rules);
		expect(draw(snapshotOf('standings', { you: ANA }))).toContain(rules);
		expect(draw(snapshotOf('spin', { you: ANA }))).not.toContain(rules);
		expect(draw(snapshotOf('round'))).not.toContain(rules);
		expect(draw(snapshotOf('round', { you: ANA }))).not.toContain(rules);
	});

	it('gives the host the skip in the spin and in a round, in each language, and no one else', () => {
		for (const language of ['en', 'es'] as const) {
			const skip = `aria-label="${LANGUAGES[language].skip}"`;
			expect(draw(snapshotOf('spin', { you: ANA }), language), language).toContain(skip);
			expect(draw(snapshotOf('round', { you: ANA }), language), language).toContain(skip);
			expect(draw(snapshotOf('standings', { you: ANA }), language), language).not.toContain(skip);
			for (const phase of PHASES) {
				expect(draw(snapshotOf(phase), language), `${language} ${phase}`).not.toContain(skip);
			}
		}
	});

	it('gives the host the skip while only watching', () => {
		const html = draw(snapshotOf('round', { you: ANA, watching: true }));
		expect(html).toContain(`aria-label="${en.skip}"`);
	});

	it('gives the host “End game” between rounds, and leaves it to the round’s game in a round', () => {
		expect(draw(snapshotOf('spin', { you: ANA }))).toContain(kit('kit.endGame'));
		expect(draw(snapshotOf('standings', { you: ANA }))).toContain(kit('kit.endGame'));
		expect(draw(snapshotOf('round', { you: ANA }))).not.toContain(kit('kit.endGame'));
		for (const phase of PHASES)
			expect(draw(snapshotOf(phase)), phase).not.toContain(kit('kit.endGame'));
	});
});

describe('a public room, which has no host', () => {
	/** `you`'s screen in `phase` of a public room: everyone seated may lead it, one who watches not. */
	const open = (phase: FixturePhase, you = BETO): string =>
		draw({ ...snapshotOf(phase, { you, host: null }), mayLead: you !== ZOE });

	it('gives nobody the skip nor “End game”', () => {
		for (const phase of [...PHASES, 'game_over'] as const) {
			expect(open(phase), phase).not.toContain(`aria-label="${en.skip}"`);
			expect(open(phase), phase).not.toContain(kit('kit.endGame'));
		}
	});

	it('gives anyone seated the way back from its podium, but not one who watches', () => {
		const back = new RegExp(`<button[^>]*>\\s*${kit('kit.toLobby')}\\s*</button>`);
		expect(open('game_over')).toMatch(back);
		expect(open('game_over', ZOE)).not.toMatch(back);
	});
});

describe('the phases under the banner, for now', () => {
	it('say the game the wheel lands on, by its name, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const html = draw(snapshotOf('spin'), language);
			expect(html, language).toContain(LANGUAGES[language].upNext);
			expect(html, language).toContain(`>${gamesOf(language).name('quiz') ?? ''}</p>`);
		}
	});

	it('give a round its place, under the banner', () => {
		const html = draw(snapshotOf('round'));
		expect(html).toMatch(/class="match[\s\S]*class="head[\s\S]*class="banner[\s\S]*class="place/);
		expect(html).not.toContain('class="frame');
	});
});

describe('the podium', () => {
	it('has no banner, and says the match is over, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const html = draw(snapshotOf('game_over'), language);
			expect(hasBanner(html), language).toBe(false);
			expect(titleOf(html), language).toBe(LANGUAGES[language]['phase.game_over']);
		}
	});

	it('keeps the player’s match points, the rules and the host’s “End game” in its header', () => {
		const t: GameTranslate<typeof en> = translatorOf(en);
		expect(chipOf(draw(snapshotOf('game_over')))).toBe(t('points', { count: 38 }));
		expect(draw(snapshotOf('game_over'))).toContain(`aria-label="${kit('kit.rules')}"`);
		expect(draw(snapshotOf('game_over', { you: ANA }))).toContain(kit('kit.endGame'));
		expect(draw(snapshotOf('game_over'))).not.toContain(kit('kit.endGame'));
	});
});

describe('a phase this version can’t draw', () => {
	it('says so, in each language, and the match goes on', () => {
		for (const language of ['en', 'es'] as const) {
			const html = draw(snapshotOf('spin', { roomPhase: 'auction' }), language);
			expect(html, language).toContain(LANGUAGES[language].unknown);
			expect(hasBanner(html), language).toBe(false);
		}
	});
});

describe('the skip’s question', () => {
	it('names the game it skips, with "Cancel" first, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf(LANGUAGES[language]);
			const game = gamesOf(language).name('quiz') ?? '';
			const html = render(SkipDialog, {
				props: {
					t,
					kit,
					game,
					claimBack: () => () => {},
					onclose() {},
					onskip() {},
				},
			}).body;
			expect(html, language).toContain(t('skipAsk', { game }));
			expect(html.indexOf(kit('kit.cancel')), language).toBeLessThan(html.indexOf(t('skip')));
		}
	});
});

describe('a round', () => {
	it('leaves its place to the round’s game, which the app plays there, with nothing of its own', () => {
		for (const language of ['en', 'es'] as const) {
			const html = draw(snapshotOf('round'), language);
			expect(html, language).toMatch(
				/class="place[^"]*"[^>]*><div class="round[^"]*"><\/div><\/div>/,
			);
			expect(html, language).not.toContain(`>${gamesOf(language).name('quiz') ?? ''}<`);
		}
	});
});

describe('a round, as one who watches it', () => {
	const NAMES = ['Ana', 'Beto', 'Caro', 'Dani'];

	/** The follow under the banner: whom it says the player watches, and its faces' buttons. */
	const followOf = (html: string) => {
		const follow = /<div class="follow[^"]*">(.*?)<\/ul><\/div>/s.exec(html)?.[1];
		if (follow === undefined) return null;
		const buttons = [...follow.matchAll(/<button\b([^>]*)>/g)].map(([, attributes = '']) => ({
			label: /aria-label="([^"]*)"/.exec(attributes)?.[1] ?? '',
			pressed: /aria-pressed="true"/.test(attributes),
		}));
		return { who: /<p class="who[^"]*">([^<]*)<\/p>/.exec(follow)?.[1] ?? '', buttons };
	};

	it('follows one of the round’s people, never the player, and names them, in each language', () => {
		for (const language of ['en', 'es'] as const) {
			const t = translatorOf(LANGUAGES[language]);
			const follow = followOf(draw(snapshotOf('round', { you: ZOE }), language));
			expect(follow?.buttons.map(({ label }) => label)).toEqual(
				NAMES.map((name) => t('follow.switch', { name })),
			);
			const pressed = follow?.buttons.flatMap(({ pressed }, i) => (pressed ? [NAMES[i]] : []));
			expect(pressed, language).toHaveLength(1);
			expect(follow?.who, language).toBe(t('follow.watching', { name: pressed?.[0] ?? '' }));
		}
	});

	it('follows nobody for one who plays, or between rounds', () => {
		expect(followOf(draw(snapshotOf('round')))).toBeNull();
		for (const phase of ['spin', 'standings', 'game_over'] as const)
			expect(followOf(draw(snapshotOf(phase, { you: ZOE }))), phase).toBeNull();
	});
});
