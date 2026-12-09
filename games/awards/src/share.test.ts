// The night as the image to share shows it: the table's best three, in the server's order, with their
// night's points, and the award the server features, as the ceremony shows it, its winners by name,
// never what it quotes; and no award where the server features none.
import { AUDIENCE_SEAT, type AwardsPhaseViews } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { ANA, BETO, CARO, DANI, gamesIn, SEATS, translatorOf, VIEWS } from './fixtures';
import { lookOf } from './look';
import { nightShared } from './share';
import { en } from './texts/en';
import { es } from './texts/es';

const NAMES: Readonly<Record<string, string>> = {
	[ANA]: 'Ana',
	[BETO]: 'Beto',
	[CARO]: 'Caro',
	[DANI]: 'Dani',
	[AUDIENCE_SEAT]: 'The audience',
};

// What someone wrote, which the disputed award quotes.
const QUOTE = 'a pineapple pizza';
const WHERE = 'Something you eat';

const disputed = {
	id: 'disputed',
	game: 'tutti_frutti',
	winners: [DANI, AUDIENCE_SEAT],
	value: 4,
	text: QUOTE,
	context: WHERE,
};

/** The night's table, four of them, with the disputed award featured. */
const TABLE: AwardsPhaseViews['table'] = {
	...VIEWS.table,
	awards: [...VIEWS.table.awards, disputed],
	table: [
		{ id: ANA, played: 7, points: 52, wins: 4, awards: ['mvp'] },
		{ id: CARO, played: 7, points: 30, wins: 1, awards: ['telepath'] },
		{ id: BETO, played: 6, points: 30, wins: 1, awards: [] },
		{ id: DANI, played: 7, points: 12, wins: 0, awards: ['disputed'] },
	],
	highlight: 'disputed',
};

const whoIn = (language: 'en' | 'es') => ({
	t: translatorOf({ en, es }[language]),
	games: gamesIn(language),
	nameOf: (id: string) => NAMES[id] ?? id,
	// Caro has a preset's avatar, and the rest their initial.
	seatOf: (id: string) => {
		const seat = SEATS.find((each) => each.id === id);
		return seat && id === CARO ? { ...seat, avatar: 'p:rocket' } : seat;
	},
});

/** Every text the image would hold, in one line. */
const textsOf = (shared: ReturnType<typeof nightShared>): string =>
	JSON.stringify(shared, (key, value: unknown) => (key === 'icon' ? undefined : value));

describe('nightShared', () => {
	it('holds the table’s best three, by their position in the server’s order, and their points', () => {
		const who = whoIn('en');
		expect(nightShared(TABLE, who).podium).toEqual([
			{ id: ANA, name: 'Ana', avatar: null, points: who.t('points', { count: 52 }), place: 1 },
			{
				id: CARO,
				name: 'Caro',
				avatar: 'p:rocket',
				points: who.t('points', { count: 30 }),
				place: 2,
			},
			{ id: BETO, name: 'Beto', avatar: null, points: who.t('points', { count: 30 }), place: 3 },
		]);
	});

	it('holds the featured award as the ceremony shows it, its winners by name, never its quote', () => {
		for (const language of ['en', 'es'] as const) {
			const who = whoIn(language);
			const { award } = nightShared(TABLE, who);
			const look = lookOf(who.t, disputed);
			expect(award).toEqual({
				icon: look.icon,
				teases: look.teases,
				game: who.t('anotherGame'),
				title: look.title,
				line: look.line,
				winners: [
					{ id: DANI, name: 'Dani', avatar: null },
					{ id: AUDIENCE_SEAT, name: 'The audience', avatar: null },
				],
			});
			const said = textsOf(nightShared(TABLE, who));
			expect(said).not.toContain(QUOTE);
			expect(said).not.toContain(WHERE);
		}
	});

	it('names the game the award is about, or the night for the night’s own', () => {
		const who = whoIn('en');
		const telepath = nightShared({ ...TABLE, highlight: 'telepath' }, who).award;
		expect(telepath?.game).toBe('Rate');
		expect(telepath?.winners.map(({ name }) => name)).toEqual(['Caro']);
		const mvp = nightShared({ ...TABLE, highlight: 'mvp' }, who).award;
		expect(mvp?.game).toBe(who.t('night'));
		expect(mvp?.title).toBe(who.t('award.mvp'));
	});

	it('holds no award where the server features none, or one the ceremony didn’t give', () => {
		const who = whoIn('en');
		const { podium, night } = nightShared(TABLE, who);
		expect(nightShared({ ...TABLE, highlight: null }, who)).toEqual({ podium, night });
		expect(nightShared({ ...TABLE, highlight: 'lucky' }, who).award).toBeUndefined();
	});
});

describe('nightShared’s night, for the postcard', () => {
	it('holds its title in the game’s words and when it began, from the view', () => {
		for (const language of ['en', 'es'] as const) {
			const who = whoIn(language);
			const { night } = nightShared(TABLE, who);
			expect(night?.title).toBe(who.t('postcardTitle'));
			expect(night?.since).toBe(TABLE.since);
		}
	});

	it('holds who won the night, by name as others read it, and nothing of it where none did', () => {
		expect(nightShared({ ...TABLE, champion: [BETO] }, whoIn('en')).night?.champion).toBe(
			'Beto won the night!',
		);
		expect(nightShared({ ...TABLE, champion: [ANA, CARO] }, whoIn('es')).night?.champion).toBe(
			'¡Ana y Caro ganaron la noche!',
		);
		expect(nightShared({ ...TABLE, champion: [] }, whoIn('en')).night).not.toHaveProperty(
			'champion',
		);
		expect(nightShared(TABLE, whoIn('en')).night).not.toHaveProperty('champion');
	});

	it('holds everyone at the night’s table, in its order, by name and avatar', () => {
		expect(nightShared(TABLE, whoIn('en')).night?.group).toEqual([
			{ id: ANA, name: 'Ana', avatar: null },
			{ id: CARO, name: 'Caro', avatar: 'p:rocket' },
			{ id: BETO, name: 'Beto', avatar: null },
			{ id: DANI, name: 'Dani', avatar: null },
		]);
	});

	it('names every winner of a tie, past the podium’s places, as the ceremony does', () => {
		const tied = { ...disputed, id: 'tied', winners: [ANA, BETO, CARO, DANI] };
		const view = { ...TABLE, awards: [tied], highlight: 'tied' };
		const shared = nightShared(view, whoIn('en'));
		expect(shared.night?.awards[0]?.winners.map(({ name }) => name)).toEqual([
			'Ana',
			'Beto',
			'Caro',
			'Dani',
		]);
		// The featured award's card keeps as many as the podium's places.
		expect(shared.award?.winners.length).toBeLessThan(4);
	});

	it('holds every award, in the ceremony’s order, as the ceremony shows it, never what it quotes', () => {
		for (const language of ['en', 'es'] as const) {
			const who = whoIn(language);
			const awards = nightShared(TABLE, who).night?.awards ?? [];
			expect(awards.map(({ title }) => title)).toEqual(
				TABLE.awards.map((award) => lookOf(who.t, award).title),
			);
			expect(awards.map(({ winners }) => winners.map(({ name }) => name))).toEqual([
				['Caro'],
				['Ana'],
				['Dani', 'The audience'],
			]);
			const said = textsOf(nightShared(TABLE, who));
			expect(said).not.toContain(QUOTE);
			expect(said).not.toContain(WHERE);
		}
	});
});
