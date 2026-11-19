import { ApiError, NetworkError } from '@partydita/core';
import { AUDIENCE_SEAT, type ApiRequest, type ProfileCard } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { createMaintenance, type Step } from './maintenance';
import { createMemberCard, type CardPlace } from './memberCard';

const LUNA = 'p-luna';

const CARD: ProfileCard = {
	user: { id: LUNA, name: 'Lunita99', kind: 'user', avatar: null, character: null, level: 7 },
	level: 7,
	founder: true,
	played: 12,
	won: 3,
	favorite: 'quiz',
	games: [{ game: 'quiz', played: 8, won: 2, best: 2710 }],
	achievements: ['first_game', 'detective'],
};

/** What draws a card, as the menu would be handed it once its code has come. */
const VIEW = { draws: 'the card' } as const;

/** A promise and the hands that settle it. */
function deferred<Value>() {
	let resolve!: (value: Value) => void;
	let reject!: (reason: unknown) => void;
	const promise = new Promise<Value>((yes, no) => {
		resolve = yes;
		reject = no;
	});
	return { promise, resolve, reject };
}

/** Lets every settled promise run its handlers. */
const settle = () => new Promise<void>((done) => setTimeout(done, 0));

/**
 * A member's card over a session whose calls the test answers one by one, and code that comes when
 * the test says, with a newer build out where `newer` says so. It records each call's path, every
 * place the card goes through, and the steps that met maintenance, which it also hands `report`,
 * if any.
 */
function setup(member: string, report?: (step: Step) => void, newer = false) {
	const calls: { path: string; answer: ReturnType<typeof deferred<unknown>> }[] = [];
	const views: ReturnType<typeof deferred<typeof VIEW>>[] = [];
	const steps: Step[] = [];
	const card = createMemberCard({
		member,
		session: {
			send<Response, Code extends string>(request: ApiRequest<Response, Code>) {
				const answer = deferred<unknown>();
				calls.push({ path: request.path, answer });
				return answer.promise as Promise<Response>;
			},
		},
		loadView() {
			const view = deferred<typeof VIEW>();
			views.push(view);
			return view.promise;
		},
		version: { checkNow: () => Promise.resolve(newer) },
		onMaintenance: (step) => {
			steps.push(step);
			report?.(step);
		},
	});
	const places: CardPlace<typeof VIEW>[] = [];
	card.subscribe((place) => places.push(place));
	return {
		card,
		calls,
		views,
		steps,
		places,
		/** The last call answers `answer`, and the code comes. */
		async answer(answer: ProfileCard | Error) {
			const call = calls.at(-1);
			if (answer instanceof Error) call?.answer.reject(answer);
			else call?.answer.resolve(answer);
			views.at(-1)?.resolve(VIEW);
			await settle();
		},
	};
}

describe('a member’s card', () => {
	it('is asked for as the menu opens, with the session, by the card’s path, and says it’s loading meanwhile', () => {
		const { calls, views, places } = setup(LUNA);
		expect(calls.map(({ path }) => path)).toEqual([`/api/profile/${LUNA}/card`]);
		expect(views).toHaveLength(1);
		expect(places).toEqual([{ kind: 'loading' }]);
	});

	it('shows the card the server answered, with what draws it, once both have come', async () => {
		const { calls, views, places, card } = setup(LUNA);
		calls[0]?.answer.resolve(CARD);
		await settle();
		expect(card.place).toEqual({ kind: 'loading' });
		views[0]?.resolve(VIEW);
		await settle();
		expect(places.at(-1)).toEqual({ kind: 'shown', card: CARD, view: VIEW });
	});

	it.each([
		['a bot', '@bot:1'],
		['the audience’s seat', AUDIENCE_SEAT],
	])('isn’t asked for %s, which has none, and nothing is said', (_, member) => {
		const { calls, views, places, card } = setup(member);
		card.retry();
		expect(calls).toEqual([]);
		expect(views).toEqual([]);
		expect(places).toEqual([{ kind: 'none' }]);
	});

	it('shows nothing, and says nothing, for a member with no profile', async () => {
		const setUp = setup(LUNA);
		await setUp.answer(new ApiError(404, { error: 'no_profile' }));
		expect(setUp.places.at(-1)).toEqual({ kind: 'none' });
		expect(setUp.steps).toEqual([]);
	});

	it('says why it failed, and "Try again" asks once more', async () => {
		const setUp = setup(LUNA);
		await setUp.answer(new NetworkError());
		expect(setUp.places.at(-1)).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.offline', retry: true },
		});
		setUp.card.retry();
		expect(setUp.calls).toHaveLength(2);
		expect(setUp.card.place).toEqual({ kind: 'loading' });
		await setUp.answer(CARD);
		expect(setUp.card.place).toEqual({ kind: 'shown', card: CARD, view: VIEW });
	});

	it('says an unexpected answer is unexpected, and a wait for too many asks offers no "Try again"', async () => {
		const unexpected = setup(LUNA);
		await unexpected.answer(new ApiError(500, { error: 'internal' }));
		expect(unexpected.card.place).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.unexpected', retry: true },
		});
		const wait = setup(LUNA);
		await wait.answer(new ApiError(429, { error: 'too_many_requests' }));
		expect(wait.card.place).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.wait', retry: false },
		});
	});

	it('fails as unexpected when the code that draws it doesn’t come, and "Try again" fetches it again', async () => {
		const { calls, views, card } = setup(LUNA);
		calls[0]?.answer.resolve(CARD);
		views[0]?.reject(new TypeError('Failed to fetch dynamically imported module'));
		await settle();
		expect(card.place).toEqual({
			kind: 'failed',
			note: { kind: 'note', text: 'failure.unexpected', retry: true },
		});
		card.retry();
		expect(views).toHaveLength(2);
	});

	it('says a new version is ready where a newer build took the code that draws it away, and "Try again" is no way past it', async () => {
		const { calls, views, card } = setup(LUNA, undefined, true);
		calls[0]?.answer.resolve(CARD);
		views[0]?.reject(new TypeError('Failed to fetch dynamically imported module'));
		await settle();
		expect(card.place).toEqual({ kind: 'outdated' });
		card.retry();
		expect(calls).toHaveLength(1);
		expect(views).toHaveLength(1);
	});

	it('says a new version is ready over the card’s own failure, which the relaunch asks again', async () => {
		const { calls, views, card } = setup(LUNA, undefined, true);
		calls[0]?.answer.reject(new NetworkError());
		views[0]?.reject(new TypeError('Failed to fetch dynamically imported module'));
		await settle();
		expect(card.place).toEqual({ kind: 'outdated' });
	});

	it('still shows nothing for a member with no profile, whatever came of its code', async () => {
		const { calls, views, card } = setup(LUNA, undefined, true);
		calls[0]?.answer.reject(new ApiError(404, { error: 'no_profile' }));
		views[0]?.reject(new TypeError('Failed to fetch dynamically imported module'));
		await settle();
		expect(card.place).toEqual({ kind: 'none' });
	});

	it('asks nothing more while one ask is on its way', () => {
		const { calls, card } = setup(LUNA);
		card.retry();
		expect(calls).toHaveLength(1);
	});

	it('shows the maintenance screen, whose "Try again" asks once more', async () => {
		const setUp = setup(LUNA);
		await setUp.answer(new ApiError(503, { error: 'maintenance' }));
		expect(setUp.steps).toHaveLength(1);
		expect(setUp.card.place).toEqual({ kind: 'loading' });
		void setUp.steps[0]?.();
		expect(setUp.calls).toHaveLength(2);
		await setUp.answer(CARD);
		expect(setUp.card.place).toEqual({ kind: 'shown', card: CARD, view: VIEW });
	});

	it('is asked for again by the maintenance screen’s "Try again" while the menu stays, once per press, the screen staying while maintenance holds', async () => {
		const maintenance = createMaintenance();
		const setUp = setup(LUNA, (step) => maintenance.report(step));
		await setUp.answer(new ApiError(503, { error: 'maintenance' }));
		const screen: boolean[] = [];
		maintenance.subscribe(({ shown }) => screen.push(shown));
		const pressed = maintenance.retry();
		expect(setUp.calls.map(({ path }) => path)).toEqual([
			`/api/profile/${LUNA}/card`,
			`/api/profile/${LUNA}/card`,
		]);
		await setUp.answer(new ApiError(503, { error: 'maintenance' }));
		await pressed;
		expect(screen.every(Boolean)).toBe(true);
		expect(setUp.card.place).toEqual({ kind: 'loading' });
		const again = maintenance.retry();
		expect(setUp.calls).toHaveLength(3);
		await setUp.answer(CARD);
		await again;
		expect(screen.indexOf(false)).toBe(screen.length - 1);
		expect(setUp.card.place).toEqual({ kind: 'shown', card: CARD, view: VIEW });
	});

	it('changes nothing once the menu closed, and asks nothing more', async () => {
		const setUp = setup(LUNA);
		setUp.card.stop();
		await setUp.answer(new ApiError(503, { error: 'maintenance' }));
		expect(setUp.places).toEqual([{ kind: 'loading' }]);
		expect(setUp.steps).toEqual([]);
		const later = setup(LUNA);
		await later.answer(new ApiError(503, { error: 'maintenance' }));
		later.card.stop();
		void later.steps[0]?.();
		later.card.retry();
		expect(later.calls).toHaveLength(1);
	});
});
