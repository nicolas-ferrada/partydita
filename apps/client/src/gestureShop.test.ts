import { ApiError, type SessionState } from '@partydita/core';
import type { ApiRequest, Me, Shop } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import { gestureLock } from './gestureLock';
import { createGestureShop } from './gestureShop';
import { shopFoot } from './shopFoot';

const LUNA = { id: 'p-luna', name: 'Luna', kind: 'user', avatar: null, character: null, level: 4 };
const SOL = { ...LUNA, id: 'p-sol', name: 'Sol' };

const shopOf = (bow: boolean, coins = 60): Shop => ({
	coins,
	items: [
		{ item: 'accessory:tophat', price: 400, wearable: false },
		{ item: 'gesture:bow', price: 50, wearable: bow },
		{ item: 'gesture:cumbia', price: 100, wearable: false },
	],
});

const meWith = (cosmetics: Shop | undefined): Me =>
	({
		user: LUNA,
		avatar: { choice: 'initial', photos: [] },
		accounts: [],
		...(cosmetics ? { cosmetics } : {}),
	}) as Me;

/** A session the test signs in and out, whose calls wait until the test answers them, in order. */
function fakeSession() {
	let state: SessionState = null;
	const runs = new Set<(state: SessionState) => void>();
	const asks: {
		readonly path: string;
		readonly body: unknown;
		answer: (body: unknown) => void;
		fail: () => void;
		refuse: (code: string) => void;
	}[] = [];
	const session = {
		subscribe(run: (state: SessionState) => void) {
			runs.add(run);
			run(state);
			return () => void runs.delete(run);
		},
		send<Response, Code extends string>(request: ApiRequest<Response, Code>): Promise<Response> {
			return new Promise<Response>((resolve, reject) => {
				asks.push({
					path: request.path,
					body: request.body,
					answer: (body) => resolve(request.parse(body)),
					fail: () => reject(new TypeError('Failed to fetch')),
					refuse: (code) => reject(new ApiError(409, { error: code })),
				});
			});
		},
	};
	return {
		session,
		asks,
		signIn(user: typeof LUNA | null) {
			state = user === null ? null : ({ user } as SessionState);
			for (const run of [...runs]) run(state);
		},
	};
}

/** Whether the player may play, which the test says. */
function fakeReady(start: boolean) {
	let state = start;
	const runs = new Set<(ready: boolean) => void>();
	return {
		ready: {
			subscribe(run: (ready: boolean) => void) {
				runs.add(run);
				run(state);
				return () => void runs.delete(run);
			},
		},
		setReady(next: boolean) {
			state = next;
			for (const run of [...runs]) run(state);
		},
	};
}

/** Lets the answers given so far reach the store. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Luna signed in, who may not play yet unless `may`. */
function setUp(may = false) {
	const fake = fakeSession();
	const { ready, setReady } = fakeReady(may);
	fake.signIn(LUNA);
	const shop = createGestureShop(fake.session, ready);
	return { ...fake, shop, setReady };
}

describe('createGestureShop', () => {
	it('asks for the account’s shop once, as the sheet first opens, and keeps it', async () => {
		const { shop, asks } = setUp();
		expect(asks).toHaveLength(0);
		shop.want();
		shop.want();
		expect(asks.map(({ path }) => path)).toEqual(['/api/me']);
		asks[0]?.answer(meWith(shopOf(false)));
		await settle();
		expect(shop.state.shop).toEqual(shopOf(false));
		shop.want();
		expect(asks).toHaveLength(1);
	});

	it('asks again at the next opening after it couldn’t, and nothing locks meanwhile', async () => {
		const { shop, asks } = setUp();
		shop.want();
		asks[0]?.fail();
		await settle();
		expect(shop.state.shop).toBeUndefined();
		shop.want();
		expect(asks).toHaveLength(2);
	});

	it('keeps no shop from a server that sells nothing, and doesn’t ask again', async () => {
		const { shop, asks } = setUp();
		shop.want();
		asks[0]?.answer(meWith(undefined));
		await settle();
		expect(shop.state.shop).toBeUndefined();
		shop.want();
		expect(asks).toHaveLength(1);
	});

	it('takes the shop a purchase leaves, over an answer still on its way', async () => {
		const { shop, asks } = setUp();
		shop.want();
		shop.replace(shopOf(true, 10));
		expect(shop.state.shop).toEqual(shopOf(true, 10));
		asks[0]?.answer(meWith(shopOf(false)));
		await settle();
		expect(shop.state.shop).toEqual(shopOf(true, 10));
		shop.want();
		expect(asks).toHaveLength(1);
	});

	it('says why the room refused a gesture, and asks for the shop again, until the sheet closes', async () => {
		const { shop, asks } = setUp();
		shop.replace(shopOf(true));
		shop.refuse();
		expect(shop.state.refused).toBe(true);
		expect(asks).toHaveLength(1);
		asks[0]?.answer(meWith(shopOf(false)));
		await settle();
		expect(shop.state).toEqual({ shop: shopOf(false), refused: true });
		shop.told();
		expect(shop.state.refused).toBe(false);
	});

	it('forgets the shop as another player signs in, or none, and asks for nothing signed out', async () => {
		const { shop, asks, signIn } = setUp();
		shop.replace(shopOf(true));
		signIn({ ...SOL });
		expect(shop.state.shop).toBeUndefined();
		shop.want();
		signIn(null);
		asks[0]?.answer(meWith(shopOf(true)));
		await settle();
		expect(shop.state.shop).toBeUndefined();
		shop.want();
		expect(asks).toHaveLength(1);
	});

	it('buys a gesture, and keeps the shop the server answers, over an ask on its way', async () => {
		const { shop, asks } = setUp();
		shop.want();
		const bought = shop.buy('gesture:bow');
		expect(asks[1]).toMatchObject({ path: '/api/profile', body: { buy: 'gesture:bow' } });
		asks[1]?.answer(shopOf(true, 10));
		expect(await bought).toEqual({ kind: 'bought', shop: shopOf(true, 10) });
		expect(shop.state.shop).toEqual(shopOf(true, 10));
		asks[0]?.answer(meWith(shopOf(false)));
		await settle();
		expect(shop.state.shop).toEqual(shopOf(true, 10));
	});

	it('makes a gesture the Shop buys the player’s, in the Shop and in the gestures’ sheet at once', async () => {
		const { shop, asks } = setUp();
		shop.replace(shopOf(false));
		const look = { body: 'pink', accessory: 'none', accent: 'white' } as const;
		expect(shopFoot('gestures', shop.state.shop, look, 'bow')).toMatchObject({
			kind: 'buyGesture',
		});
		expect(gestureLock(shop.state.shop, 'bow')).toMatchObject({ kind: 'sold' });
		const bought = shop.buy('gesture:bow');
		asks[0]?.answer(shopOf(true, 10));
		expect(await bought).toMatchObject({ kind: 'bought' });
		expect(shopFoot('gestures', shop.state.shop, look, 'bow')).toEqual({ kind: 'none' });
		expect(gestureLock(shop.state.shop, 'bow')).toBeUndefined();
	});

	it('buys a piece the Shop wears too, and keeps the shop the server answers', async () => {
		const { shop, asks } = setUp();
		shop.replace(shopOf(false, 500));
		const bought = shop.buy('accessory:tophat');
		expect(asks[0]).toMatchObject({ path: '/api/profile', body: { buy: 'accessory:tophat' } });
		const after: Shop = {
			coins: 100,
			items: shopOf(false).items.map((line) =>
				line.item === 'accessory:tophat' ? { ...line, wearable: true } : line,
			),
		};
		asks[0]?.answer(after);
		expect(await bought).toEqual({ kind: 'bought', shop: after });
		expect(shop.state.shop).toEqual(after);
	});

	it('asks for the shop again where a purchase found it out of date, and says what it came to', async () => {
		const { shop, asks } = setUp();
		shop.replace(shopOf(false));
		const stale = shop.buy('gesture:bow');
		asks[0]?.refuse('owned');
		expect(await stale).toEqual({ kind: 'stale' });
		expect(asks.map(({ path }) => path)).toEqual(['/api/profile', '/api/me']);
		asks[1]?.answer(meWith(shopOf(true)));
		await settle();
		expect(shop.state.shop).toEqual(shopOf(true));
		const refused = shop.buy('gesture:cumbia');
		asks[2]?.refuse('try_again');
		expect(await refused).toEqual({ kind: 'refused', text: 'account.buyTryAgain' });
		expect(shop.state.shop).toEqual(shopOf(true));
		expect(asks).toHaveLength(3);
	});

	it('keeps nothing a purchase answers once another player signed in', async () => {
		const { shop, asks, signIn } = setUp();
		const bought = shop.buy('gesture:bow');
		signIn({ ...SOL });
		asks[0]?.answer(shopOf(true, 10));
		expect(await bought).toMatchObject({ kind: 'bought' });
		expect(shop.state.shop).toBeUndefined();
	});

	it('keeps it as the same player’s session is renewed', () => {
		const { shop, signIn } = setUp();
		shop.replace(shopOf(true));
		signIn({ ...LUNA });
		expect(shop.state.shop).toEqual(shopOf(true));
	});

	it('asks for the shop once the player may play, for the coins the bar shows', async () => {
		const { shop, asks, setReady } = setUp();
		expect(asks).toHaveLength(0);
		setReady(true);
		expect(asks.map(({ path }) => path)).toEqual(['/api/me']);
		asks[0]?.answer(meWith(shopOf(false, 245)));
		await settle();
		expect(shop.state.shop?.coins).toBe(245);
		shop.want();
		expect(asks).toHaveLength(1);
	});

	it('asks for a new player’s shop who may play, whichever says so first', async () => {
		const fake = fakeSession();
		const { ready, setReady } = fakeReady(false);
		const shop = createGestureShop(fake.session, ready);
		// The page's own order: may play is told before the shop hears who the player is.
		setReady(true);
		expect(fake.asks).toHaveLength(0);
		fake.signIn(LUNA);
		expect(fake.asks).toHaveLength(1);
		fake.signIn({ ...SOL });
		expect(fake.asks).toHaveLength(2);
		fake.asks[1]?.answer(meWith(shopOf(false, 7)));
		await settle();
		expect(shop.state.shop?.coins).toBe(7);
	});

	it('asks for the shop again after a game gave coins, keeping the coins it had meanwhile', async () => {
		const { shop, asks } = setUp(true);
		asks[0]?.answer(meWith(shopOf(false, 60)));
		await settle();
		shop.earned({ coins: 0 });
		shop.earned({});
		expect(asks).toHaveLength(1);
		shop.earned({ coins: 12 });
		expect(asks).toHaveLength(2);
		expect(shop.state.shop?.coins).toBe(60);
		asks[1]?.answer(meWith(shopOf(false, 72)));
		await settle();
		expect(shop.state.shop?.coins).toBe(72);
	});

	it('asks for nothing a game gave once the player is signed out', () => {
		const { shop, asks, signIn } = setUp();
		signIn(null);
		shop.earned({ coins: 12 });
		expect(asks).toHaveLength(0);
	});

	it('tells each change to whoever follows it', () => {
		const { shop } = setUp();
		const seen: boolean[] = [];
		shop.subscribe((state) => seen.push(state.refused));
		shop.refuse();
		shop.told();
		expect(seen).toEqual([false, true, false]);
	});
});
