// The faked server speaks the API as packages/protocol reads it: a change to the contract that the
// faked server's data no longer meets fails here, before any browser plays it.
import {
	acceptConsent,
	answerDaily,
	CLOSE_CODES,
	buyItem,
	changeProfile,
	findRoomByCode,
	getActivityRoom,
	getDailyStatus,
	getMe,
	getMyProfile,
	getProfileCard,
	getPublicPeople,
	getRoomTicket,
	hasCard,
	installDaily,
	myRoom,
	readServerMessage,
	readSessionClaims,
	refreshSession,
	signInAsGuest,
	signInWithDiscordActivity,
	startDaily,
	type ApiRequest,
	type CloseCode,
} from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { STATES } from './states.ts';
import {
	ACTIVITY_ROOM,
	ANA,
	BETO,
	CARO,
	CODE,
	DAILY_QUESTION,
	DANI,
	FRIENDS_CODE,
	FRIENDS_ID,
	ROOM_ID,
	ZOE,
} from './world.ts';

// Every call the faked server answers, as the app makes it.
const CALLS: readonly ApiRequest<unknown, string>[] = [
	refreshSession(),
	signInWithDiscordActivity('a11y-code'),
	// The entry's guest, whichever nickname it comes in with.
	signInAsGuest('Beto'),
	acceptConsent(),
	getMe(),
	getMyProfile(),
	// The changes to the profile a state answers: buying, and the entry's guest saving the character
	// it showed.
	buyItem('face:glasses'),
	changeProfile({ character: 'mint.beanie.pink' }),
	getDailyStatus('en'),
	startDaily('en'),
	...[answerDaily(DAILY_QUESTION, 1)].filter((call) => call !== null),
	installDaily('a11y-instance', 'en'),
	myRoom('en'),
	findRoomByCode(CODE),
	getRoomTicket(ROOM_ID),
	findRoomByCode(FRIENDS_CODE),
	getRoomTicket(FRIENDS_ID),
	getActivityRoom({ instanceId: 'a11y-instance', locale: 'en' }),
	getRoomTicket(ACTIVITY_ROOM.roomId),
	getPublicPeople(),
	...[ANA, BETO, CARO, DANI, ZOE].filter(hasCard).map(getProfileCard),
];

describe('the screen states', () => {
	it('each have a name of their own', () => {
		const names = STATES.map((state) => state.name);
		expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
	});

	it('keep a session the app can read', () => {
		for (const { session } of STATES) {
			if (session !== null) expect(readSessionClaims(session)).toBeDefined();
		}
	});

	it("answer each call with a body the API's reader takes", () => {
		for (const state of STATES) {
			for (const answer of state.answers) {
				if (!answer.path.startsWith('/api/') || answer.status !== 200) continue;
				// A call's query isn't the faked server's to answer: the path is.
				const call = CALLS.find(
					({ method, path }) => method === answer.method && path.split('?')[0] === answer.path,
				);
				expect(call, `${state.name}: ${answer.method} ${answer.path}`).toBeDefined();
				expect(() => call?.parse(answer.body)).not.toThrow();
			}
		}
	});

	it("wait for the shared image, not for the share sheet that shows while it's drawn", () => {
		// The button that shares the image comes with it: walked before, the sheet would show without
		// it to the keyboard and with it to the d-pad a moment later.
		const sheetAlone = STATES.filter(
			({ shows }) =>
				typeof shows !== 'string' && shows.role === 'dialog' && shows.name === 'share.share',
		);
		expect(sheetAlone.map(({ name }) => name)).toEqual([]);
	});

	it("open their rooms with messages the room's socket reads", () => {
		for (const state of STATES) {
			if (!state.room) continue;
			const sent = [
				state.room.welcome,
				...(state.rooms ?? []).map((room) => room.welcome),
				...state.steps.flatMap((step) => ('send' in step ? [step.send] : [])),
			];
			for (const message of sent) {
				expect(readServerMessage(JSON.stringify(message)), state.name).not.toBeNull();
			}
		}
	});

	it("close their rooms' sockets with a code and a reason the server closes them with", () => {
		for (const state of STATES) {
			for (const step of state.steps) {
				if (!('close' in step)) continue;
				const { code, reason } = step.close;
				const reasons: readonly string[] = CLOSE_CODES[code as CloseCode]?.reasons ?? [];
				expect(reasons, state.name).toContain(reason);
			}
		}
	});
});
