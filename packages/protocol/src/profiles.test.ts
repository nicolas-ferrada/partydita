import { describe, expect, it } from 'vitest';
import { AUDIENCE_SEAT } from './games';
import { ProtocolError } from './parse';
import {
	getMyProfile,
	getProfileCard,
	hasCard,
	MY_PROFILE_ERROR_CODES,
	parseMyProfile,
	parseProfileCard,
	PROFILE_CARD_ERROR_CODES,
	type CardHolderId,
	type MyProfileErrorCode,
	type ProfileCardErrorCode,
} from './profiles';

const LUNA = '5b0f3c2e-8f4e-4a59-9d7a-2a8f2b1d6c11';
const BETO = '9d1e2f3a-4b5c-4d6e-8f70-81a2b3c4d5e6';
const BOTS = ['@bot:1', '@bot:2', '@bot:3'];

const user = (id: string, name: string, level: number) => ({
	id,
	name,
	kind: 'user',
	avatar: 'p:rocket',
	character: null,
	level,
});

const profile = {
	user: user(LUNA, 'Luna', 7),
	level: { xp: 212, level: 7, into: 15, needed: 64 },
	founder: true,
	foundersOpen: true,
	played: 12,
	won: 3,
	favorite: 'quiz',
	games: [
		{ game: 'quiz', played: 5, won: 2, best: 2710 },
		{ game: 'impostor', played: 4, won: 1, best: 3 },
	],
	achievements: [
		{ id: 'first_game', done: true, progress: 1, goal: 1 },
		{ id: 'faithful', done: false, progress: 12, goal: 50 },
	],
	recent: [
		{ game: 'quiz', endedAt: 1762790400000, place: 1, won: true, players: 4 },
		{ game: 'impostor', endedAt: 1762786800000, place: null, won: false, players: 5 },
	],
	playedWith: [
		{ id: BETO, name: 'Beto', avatar: null, games: 9 },
		{ id: 'c71f0e52-2d4b-4b8e-9a3c-5f6e7d8c9b0a', name: 'Caro', avatar: 'p:bolt', games: 4 },
	],
};

const card = {
	user: user(BETO, 'Beto', 12),
	level: 12,
	founder: false,
	played: 30,
	won: 8,
	favorite: 'twenty_one',
	games: [
		{ game: 'twenty_one', played: 14, won: 5, best: 9 },
		{ game: 'dilemma', played: 10, won: 2, best: 7 },
	],
	achievements: ['first_game', 'natural'],
};

/** An id as a screen would hand it over, once `hasCard` took it. */
function holder(id: string): CardHolderId {
	if (!hasCard(id)) throw new Error('no card');
	return id;
}

describe('parseMyProfile', () => {
	it('reads the player’s level, totals, achievements, last games and who they play with', () => {
		expect(parseMyProfile(profile)).toEqual(profile);
	});

	it('reads the coins the player has where the server counts them, and none where it doesn’t', () => {
		expect(parseMyProfile({ ...profile, coins: 120 }).coins).toBe(120);
		expect(parseMyProfile(profile).coins).toBeUndefined();
		expect(() => parseMyProfile({ ...profile, coins: '120' })).toThrow();
	});

	it('ignores fields it doesn’t know, at any depth', () => {
		const extended = {
			...profile,
			level: { ...profile.level, rank: 'silver' },
			games: [{ ...profile.games[0], minutes: 40 }],
			achievements: [{ ...profile.achievements[0], at: 1 }],
			recent: [{ ...profile.recent[0], room: 'KMRT' }],
			playedWith: [{ ...profile.playedWith[0], kind: 'user' }],
			streak: 3,
		};
		expect(parseMyProfile(extended)).toEqual({
			...profile,
			games: [profile.games[0]],
			achievements: [profile.achievements[0]],
			recent: [profile.recent[0]],
			playedWith: [profile.playedWith[0]],
		});
	});

	it('reads an achievement and a game this app doesn’t know as they came', () => {
		const newer = {
			...profile,
			favorite: 'karaoke',
			games: [{ game: 'karaoke', played: 6, won: 1, best: 40 }, ...profile.games],
			achievements: [
				...profile.achievements,
				{ id: 'speed_demon', done: false, progress: 2, goal: 9 },
			],
			recent: [{ game: 'karaoke', endedAt: 1762794000000, place: 3, won: false, players: 6 }],
		};
		expect(parseMyProfile(newer)).toEqual(newer);
	});

	it('reads a profile with no games, no last games and nobody played with', () => {
		const fresh = {
			...profile,
			level: { xp: 0, level: 1, into: 0, needed: 40 },
			founder: false,
			played: 0,
			won: 0,
			favorite: null,
			games: [],
			recent: [],
			playedWith: [],
		};
		expect(parseMyProfile(fresh)).toEqual(fresh);
	});

	it('refuses an off-shape answer', () => {
		const [first] = profile.achievements;
		const [last] = profile.recent;
		const [game] = profile.games;
		const [mate] = profile.playedWith;
		const offShape = [
			{ ...profile, user: undefined },
			{ ...profile, level: 7 },
			{ ...profile, level: { xp: 212, level: 7, into: 15 } },
			{ ...profile, level: { xp: 212, into: 15, needed: 64 } },
			{ ...profile, founder: undefined },
			{ ...profile, foundersOpen: 'yes' },
			{ ...profile, played: undefined },
			{ ...profile, won: '3' },
			{ ...profile, favorite: undefined },
			{ ...profile, favorite: 7 },
			{ ...profile, games: {} },
			{ ...profile, games: [{ ...game, best: undefined }] },
			{ ...profile, games: [{ ...game, game: null }] },
			{ ...profile, achievements: [{ ...first, goal: undefined }] },
			{ ...profile, achievements: [{ ...first, done: 'true' }] },
			{ ...profile, achievements: [{ ...first, progress: null }] },
			{ ...profile, achievements: ['first_game'] },
			{ ...profile, recent: [{ ...last, place: '1' }] },
			{ ...profile, recent: [{ ...last, place: false }] },
			{ ...profile, recent: [{ ...last, place: undefined }] },
			{ ...profile, recent: [{ ...last, players: undefined }] },
			{ ...profile, recent: [{ ...last, won: undefined }] },
			{ ...profile, playedWith: [{ ...mate, games: undefined }] },
			{ ...profile, playedWith: [{ ...mate, avatar: undefined }] },
			{ ...profile, playedWith: undefined },
		];
		for (const body of offShape) expect(() => parseMyProfile(body)).toThrow(ProtocolError);
	});
});

describe('parseProfileCard', () => {
	it('reads a player’s level, totals and the achievements they have', () => {
		expect(parseProfileCard(card)).toEqual(card);
	});

	it('ignores fields it doesn’t know, and never keeps a history', () => {
		const extended = { ...card, recent: profile.recent, playedWith: profile.playedWith };
		expect(parseProfileCard(extended)).toEqual(card);
	});

	it('reads an achievement and a game this app doesn’t know as they came', () => {
		const newer = {
			...card,
			favorite: 'karaoke',
			games: [{ game: 'karaoke', played: 20, won: 4, best: 40 }],
			achievements: ['speed_demon', 'first_game'],
		};
		expect(parseProfileCard(newer)).toEqual(newer);
	});

	it('reads a card with no games and no achievements', () => {
		const fresh = { ...card, played: 0, won: 0, favorite: null, games: [], achievements: [] };
		expect(parseProfileCard(fresh)).toEqual(fresh);
	});

	it('refuses an off-shape answer', () => {
		const [game] = card.games;
		const offShape = [
			{ ...card, user: undefined },
			{ ...card, level: { level: 12 } },
			{ ...card, level: undefined },
			{ ...card, founder: 'no' },
			{ ...card, played: undefined },
			{ ...card, won: null },
			{ ...card, favorite: undefined },
			{ ...card, games: [{ ...game, played: undefined }] },
			{ ...card, achievements: [{ id: 'first_game', done: true, progress: 1, goal: 1 }] },
			{ ...card, achievements: undefined },
		];
		for (const body of offShape) expect(() => parseProfileCard(body)).toThrow(ProtocolError);
	});
});

describe('hasCard', () => {
	it('says a player has a card', () => {
		expect(hasCard(LUNA)).toBe(true);
		expect(hasCard(BETO)).toBe(true);
	});

	it('says no bot and not the audience’s seat have one', () => {
		for (const id of [...BOTS, AUDIENCE_SEAT]) expect(hasCard(id), id).toBe(false);
	});
});

describe('the profiles’ calls', () => {
	it('ask for the player’s own profile, with the session', () => {
		expect(getMyProfile()).toEqual({
			method: 'GET',
			path: '/api/profile',
			session: 'required',
			parse: parseMyProfile,
			errors: MY_PROFILE_ERROR_CODES,
		});
		expect(MY_PROFILE_ERROR_CODES).toEqual(['session_revoked']);
	});

	it('ask for a player’s card by their id, with the session', () => {
		expect(getProfileCard(holder(BETO))).toEqual({
			method: 'GET',
			path: `/api/profile/${BETO}/card`,
			session: 'required',
			parse: parseProfileCard,
			errors: PROFILE_CARD_ERROR_CODES,
		});
		expect(PROFILE_CARD_ERROR_CODES).toEqual(['no_profile']);
		expect(getProfileCard(holder('a/b?c')).path).toBe('/api/profile/a%2Fb%3Fc/card');
	});

	it('never build a card’s request for a bot’s id or the audience’s seat', () => {
		const members = [LUNA, '@bot:1', AUDIENCE_SEAT, BETO, '@bot:3'];
		expect(members.filter(hasCard).map((id) => getProfileCard(id).path)).toEqual([
			`/api/profile/${LUNA}/card`,
			`/api/profile/${BETO}/card`,
		]);
		// Checked by the types, so never called.
		const unchecked = (id: string) => [
			// @ts-expect-error: a bot's id never goes to the card's call.
			getProfileCard('@bot:1'),
			// @ts-expect-error: nor does the audience's seat.
			getProfileCard(AUDIENCE_SEAT),
			// @ts-expect-error: nor any id `hasCard` didn't take.
			getProfileCard(id),
		];
		expect(unchecked).toBeTypeOf('function');
	});

	it('type their codes apart', () => {
		const revoked: MyProfileErrorCode = 'session_revoked';
		const missing: ProfileCardErrorCode = 'no_profile';
		// @ts-expect-error: the card's call never answers it.
		const other: ProfileCardErrorCode = 'session_revoked';
		expect(MY_PROFILE_ERROR_CODES).toContain(revoked);
		expect(PROFILE_CARD_ERROR_CODES).toContain(missing);
		expect(PROFILE_CARD_ERROR_CODES).not.toContain(other);
	});
});
