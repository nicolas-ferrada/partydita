// A game carried from a public room's catalog to the player's private room: the way there, their
// own room or, inside an Activity, the call's room, the player sat at its table again; and whether
// their app picks the game once they're there, only where they host it.
import { describe, expect, it } from 'vitest';
import { carriedTo, goPrivate, type PrivateWay } from './carry';
import type { Destination, Place } from '../publicWays';
import type { Home, RoomFailure } from '../rooms';

/** The app's ways as the carry uses them, saying what each was asked, `found` the own room's look. */
function waysOf(home: Home, found?: RoomFailure) {
	const asked: string[] = [];
	const way: PrivateWay = {
		ways: {
			go: (place: Place, to: Destination) => {
				asked.push(`go ${place} ${to}`);
				return Promise.resolve(found);
			},
		},
		rooms: {
			home,
			leave: () => void asked.push('leave'),
		},
		play: { press: () => void asked.push('sit') },
	};
	return { way, asked };
}

describe('the way to the player’s private room', () => {
	it('is the way to their own room, where home is it, and sits them at its table', async () => {
		const { way, asked } = waysOf('mine');
		await expect(goPrivate(way)).resolves.toBeUndefined();
		expect(asked).toEqual(['go chip mine', 'sit']);
	});

	it('says why their own room didn’t come, and leaves them where they are', async () => {
		const { way, asked } = waysOf('mine', 'failure.wait');
		await expect(goPrivate(way)).resolves.toBe('failure.wait');
		expect(asked).toEqual(['go chip mine']);
	});

	it('is Leave inside an Activity, home being the call’s room, and sits them at its table', async () => {
		const { way, asked } = waysOf('activity');
		await expect(goPrivate(way)).resolves.toBeUndefined();
		expect(asked).toEqual(['leave', 'sit']);
	});
});

describe('the game the player carries there', () => {
	const open = { hosting: true, live: true };

	it('waits in the public room they leave, and while the next room opens', () => {
		expect(carriedTo({ public: true, game: null }, open)).toBe('wait');
		expect(carriedTo({ game: null }, { hosting: true, live: false })).toBe('wait');
	});

	it('is picked in a room they host, where no game runs', () => {
		expect(carriedTo({ game: null }, open)).toBe('pick');
	});

	it('is dropped where someone else hosts the room, as an Activity’s may be, or a game runs', () => {
		expect(carriedTo({ game: null }, { hosting: false, live: true })).toBe('drop');
		const running = { id: 'quiz', phase: 'question', deadline: null, view: null };
		expect(carriedTo({ game: running }, open)).toBe('drop');
	});
});
