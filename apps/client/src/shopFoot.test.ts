import type { Character, Shop } from '@partydita/protocol';
import { describe, expect, it } from 'vitest';
import type { Bought } from './account';
import { buyInTurn, earnedToSay, footOf, shopFoot } from './shopFoot';
import { SHOP_TABS, type ShopTab } from './shopTabs';

const SHOP: Shop = {
	coins: 250,
	items: [
		{ item: 'accessory:straw', price: 100, wearable: true },
		{ item: 'accessory:flower', price: 100, wearable: false },
		{ item: 'accessory:tophat', price: 400, wearable: false },
		{ item: 'accessory:crown', rank: 'gold', wearable: false },
		{ item: 'face:glasses', price: 150, wearable: false },
		{ item: 'face:mask', achievement: 'chameleon', wearable: false },
		{ item: 'neck:medal', event: 'night_winner', wearable: false },
		{ item: 'pattern:dots', price: 100, wearable: false },
		{ item: 'body:teal', price: 50, wearable: false },
		{ item: 'accent:gold', price: 50, wearable: false },
		{ item: 'gesture:bow', price: 50, wearable: false },
		{ item: 'gesture:cumbia', price: 300, wearable: false },
		{ item: 'gesture:laugh', rank: 'silver', wearable: false },
	],
};

const bare: Character = { body: 'pink', accessory: 'none', accent: 'white' };
const wearing = (change: Partial<Character>): Character => ({ ...bare, ...change });

/** The shop as buying `item` leaves it, as the server answers the purchase. */
const buying = (shop: Shop, item: string): Shop => {
	const price = shop.items.find((line) => line.item === item)?.price ?? 0;
	return {
		coins: shop.coins - price,
		items: shop.items.map((line) => (line.item === item ? { ...line, wearable: true } : line)),
	};
};

describe('footOf', () => {
	it('saves a look that is all the player’s: free, bought, or without a shop', () => {
		expect(footOf(SHOP, bare)).toEqual({ kind: 'save' });
		expect(footOf(SHOP, wearing({ accessory: 'straw', face: 'nose' }))).toEqual({ kind: 'save' });
		expect(footOf(undefined, wearing({ accessory: 'crown', face: 'glasses' }))).toEqual({
			kind: 'save',
		});
	});

	it('buys and wears pieces for sale the coins pay for: each by its name and price, and their total', () => {
		expect(footOf(SHOP, wearing({ accessory: 'flower', face: 'glasses' }))).toEqual({
			kind: 'buy',
			pieces: [
				{
					item: 'accessory:flower',
					name: 'character.accessory.flower',
					lock: { kind: 'price', price: 100 },
				},
				{
					item: 'face:glasses',
					name: 'character.face.glasses',
					lock: { kind: 'price', price: 150 },
				},
			],
			total: 250,
		});
	});

	it('lists them in the picker’s order: the body, the head, the face, the neck, the pattern, the color', () => {
		const foot = footOf(
			{ ...SHOP, coins: 1000 },
			{ body: 'teal', accessory: 'flower', accent: 'gold', face: 'glasses', pattern: 'dots' },
		);
		expect(foot.kind === 'buy' && foot.pieces.map(({ item }) => item)).toEqual([
			'body:teal',
			'accessory:flower',
			'face:glasses',
			'pattern:dots',
			'accent:gold',
		]);
		expect(foot.kind === 'buy' && foot.pieces.map(({ name }) => name)).toEqual([
			'character.color.teal',
			'character.accessory.flower',
			'character.face.glasses',
			'character.pattern.dots',
			'character.color.gold',
		]);
	});

	it('with too few coins, has no button: every piece for sale is in the way, and how many more coins they take', () => {
		expect(footOf(SHOP, wearing({ accessory: 'tophat' }))).toEqual({
			kind: 'blocked',
			pieces: [
				{
					item: 'accessory:tophat',
					name: 'character.accessory.tophat',
					lock: { kind: 'price', price: 400 },
				},
			],
			missing: 150,
		});
		// Each alone, the coins pay for it; together, they don't.
		const both = footOf(SHOP, wearing({ accessory: 'flower', pattern: 'dots', face: 'glasses' }));
		expect(both).toMatchObject({ kind: 'blocked', missing: 100 });
		expect(both.kind === 'blocked' && both.pieces.map(({ item }) => item)).toEqual([
			'accessory:flower',
			'face:glasses',
			'pattern:dots',
		]);
	});

	it('has no button for a rank’s, an achievement’s or an event’s piece: only those are in the way', () => {
		const foot = footOf(
			SHOP,
			wearing({ accessory: 'crown', face: 'mask', neck: 'medal', pattern: 'dots' }),
		);
		expect(foot).toEqual({
			kind: 'blocked',
			pieces: [
				{
					item: 'accessory:crown',
					name: 'character.accessory.crown',
					lock: { kind: 'rank', rank: 'gold' },
				},
				{
					item: 'face:mask',
					name: 'character.face.mask',
					lock: { kind: 'achievement', achievement: 'chameleon' },
				},
				{
					item: 'neck:medal',
					name: 'character.neck.medal',
					lock: { kind: 'event', event: 'night_winner' },
				},
			],
			missing: 0,
		});
	});

	it('with an earned piece and too few coins besides, names them all and the coins it takes', () => {
		const foot = footOf(SHOP, wearing({ accessory: 'tophat', neck: 'medal' }));
		expect(foot).toMatchObject({ kind: 'blocked', missing: 150 });
		expect(foot.kind === 'blocked' && foot.pieces.map(({ item }) => item)).toEqual([
			'accessory:tophat',
			'neck:medal',
		]);
	});

	it('counts what’s left once a piece is bought: the button’s total, or "Save"', () => {
		const look = wearing({ accessory: 'flower', face: 'glasses' });
		const once = buying(SHOP, 'accessory:flower');
		expect(footOf(once, look)).toMatchObject({ kind: 'buy', total: 150 });
		expect(footOf(once, look).kind === 'buy' && footOf(once, look)).toMatchObject({
			pieces: [{ item: 'face:glasses' }],
		});
		expect(footOf(buying(once, 'face:glasses'), look)).toEqual({ kind: 'save' });
	});
});

describe('shopFoot', () => {
	const PIECE_TABS = SHOP_TABS.filter((tab) => tab !== 'gestures');
	const look = wearing({ accessory: 'flower', face: 'glasses' });

	it('on every piece’s tab and the colors’, is the look’s, whichever gesture was picked', () => {
		for (const tab of PIECE_TABS) {
			expect(shopFoot(tab, SHOP, look, 'bow')).toEqual(footOf(SHOP, look));
			expect(shopFoot(tab, SHOP, bare, undefined)).toEqual({ kind: 'save' });
		}
		expect(PIECE_TABS).toHaveLength(5);
	});

	it('on the gestures’, buys the gesture picked where the coins pay for it, whatever the look', () => {
		expect(shopFoot('gestures', SHOP, look, 'bow')).toEqual({
			kind: 'buyGesture',
			piece: {
				item: 'gesture:bow',
				name: 'moments.gesture.bow',
				lock: { kind: 'price', price: 50 },
			},
			price: 50,
		});
	});

	it('on the gestures’, says how many more coins the one picked takes, with no button', () => {
		expect(shopFoot('gestures', SHOP, bare, 'cumbia')).toEqual({
			kind: 'blocked',
			pieces: [
				{
					item: 'gesture:cumbia',
					name: 'moments.gesture.cumbia',
					lock: { kind: 'price', price: 300 },
				},
			],
			missing: 50,
		});
	});

	it('on the gestures’, says how one that no coins buy is had, with no button', () => {
		expect(shopFoot('gestures', SHOP, bare, 'laugh')).toEqual({
			kind: 'blocked',
			pieces: [
				{
					item: 'gesture:laugh',
					name: 'moments.gesture.laugh',
					lock: { kind: 'rank', rank: 'silver' },
				},
			],
			missing: 0,
		});
	});

	it('on the gestures’, offers nothing for one that’s the player’s, for none picked, or without a shop', () => {
		expect(shopFoot('gestures', SHOP, look, 'wave')).toEqual({ kind: 'none' });
		expect(shopFoot('gestures', SHOP, look, undefined)).toEqual({ kind: 'none' });
		expect(shopFoot('gestures', undefined, look, 'bow')).toEqual({ kind: 'none' });
		expect(shopFoot('gestures', buying(SHOP, 'gesture:bow'), look, 'bow')).toEqual({
			kind: 'none',
		});
	});
});

describe('earnedToSay', () => {
	const look = wearing({ accessory: 'crown', face: 'mask', neck: 'medal', body: 'teal' });
	const EARNED_TEAL: Shop = {
		...SHOP,
		items: SHOP.items.map((line) =>
			line.item === 'body:teal' ? { item: 'body:teal', rank: 'silver', wearable: false } : line,
		),
	};
	const pieces = (shop: Shop) => {
		const foot = footOf(shop, look);
		return foot.kind === 'blocked' ? foot.pieces : [];
	};
	const said = (tab: ShopTab) => earnedToSay(tab, pieces(EARNED_TEAL)).map(({ item }) => item);

	it('says how the pieces of the tab that shows are had', () => {
		expect(said('neck')).toEqual(['neck:medal']);
		expect(said('face')).toEqual(['face:mask']);
		expect(said('colors')).toEqual(['body:teal']);
	});

	it('says how the first is had on a tab with none of them, and nothing for pieces for sale', () => {
		expect(said('pattern')).toEqual(['body:teal']);
		expect(said('gestures')).toEqual(['body:teal']);
		const bought = footOf(SHOP, wearing({ accessory: 'tophat' }));
		expect(earnedToSay('accessory', bought.kind === 'blocked' ? bought.pieces : [])).toEqual([]);
	});

	it('says how the gesture picked is had, on its tab', () => {
		const foot = shopFoot('gestures', SHOP, bare, 'laugh');
		const items = earnedToSay('gestures', foot.kind === 'blocked' ? foot.pieces : []);
		expect(items.map(({ item }) => item)).toEqual(['gesture:laugh']);
	});
});

describe('buyInTurn', () => {
	const PIECES = [{ item: 'accessory:flower' }, { item: 'face:glasses' }];

	/** A purchase answered by `answers`, by item, as bought where it has none; and what was asked. */
	function fakeBuy(answers: Readonly<Record<string, Bought>> = {}) {
		let shop = SHOP;
		const asked: string[] = [];
		const told: Shop[] = [];
		const buy = (item: string): Promise<Bought> => {
			asked.push(item);
			const answer = answers[item];
			if (answer) return Promise.resolve(answer);
			shop = buying(shop, item);
			return Promise.resolve({ kind: 'bought', shop });
		};
		return { buy, asked, told, onBought: (bought: Shop) => void told.push(bought) };
	}

	it('buys each in turn, and tells each shop the server answered', async () => {
		const fake = fakeBuy();
		expect(await buyInTurn(PIECES, { ...fake, stop: () => false })).toEqual({ kind: 'bought' });
		expect(fake.asked).toEqual(['accessory:flower', 'face:glasses']);
		expect(fake.told.map(({ coins }) => coins)).toEqual([150, 0]);
	});

	it('stops at a purchase refused partway, keeping the ones before, and says why', async () => {
		const refused: Bought = { kind: 'refused', text: 'account.buyTryAgain' };
		const fake = fakeBuy({ 'face:glasses': refused });
		expect(await buyInTurn(PIECES, { ...fake, stop: () => false })).toEqual(refused);
		expect(fake.told).toHaveLength(1);
		expect(footOf(fake.told[0], wearing({ accessory: 'flower', face: 'glasses' }))).toMatchObject({
			kind: 'buy',
			total: 150,
		});
	});

	it('stops at a shop out of date or no answer, buying nothing after it', async () => {
		const stale = fakeBuy({ 'accessory:flower': { kind: 'stale' } });
		expect(await buyInTurn(PIECES, { ...stale, stop: () => false })).toEqual({ kind: 'stale' });
		expect(stale.asked).toEqual(['accessory:flower']);
		const offline: Bought = { kind: 'note', text: 'failure.offline', retry: true };
		const lost = fakeBuy({ 'face:glasses': offline });
		expect(await buyInTurn(PIECES, { ...lost, stop: () => false })).toEqual(offline);
		expect(lost.told).toHaveLength(1);
	});

	it('stops before the next piece where the look changed meanwhile, the one bought told', async () => {
		const fake = fakeBuy();
		const stop = () => fake.asked.length > 0;
		expect(await buyInTurn(PIECES, { ...fake, stop })).toEqual({ kind: 'stopped' });
		expect(fake.asked).toEqual(['accessory:flower']);
		expect(fake.told).toHaveLength(1);
	});
});
