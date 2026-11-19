// The Shop's foot, by the tab that shows. On a piece's tab, from every piece of the look that the
// player doesn't own, as the server's shop says: "Save", "Buy and wear" with each piece's price
// and their total, or the pieces in the way, each with how it's gotten; and its one press, which
// buys the pieces in turn. On the gestures' tab, from the gesture picked: "Buy" with its price, or
// how many more coins it takes or how it's gotten, and nothing where it's the player's. The prices
// are the shop's, and the server sells or refuses: nothing here decides.
import type { MessageKey } from '@partydita/core';
import type { Character, PlazaGesture, Shop } from '@partydita/protocol';
import type { Bought } from './account';
import { COLOR_NAMES, PIECE_CHOICES, pieceOf, PIECES } from './characterChoices';
import { lockOf, type EarnedLock, type Lock } from './characterLocks';
import { GESTURE_WORDS } from './plazaMoments';
import type { ShopTab } from './shopTabs';

/** A piece of the look, or a gesture, that the player doesn't own. */
export interface FootPiece {
	/** As the shop names it, `<part>:<name>`, or `gesture:<id>`. */
	readonly item: string;
	/** Its name, as its choice says it. */
	readonly name: MessageKey;
	readonly lock: Lock;
}

/** What the foot offers for the look. */
export type Foot =
	/** The look is all the player's: "Save". */
	| { readonly kind: 'save' }
	/**
	 * Only pieces for sale, which the player's coins pay for: each with its price, and "Buy and wear"
	 * for their total.
	 */
	| { readonly kind: 'buy'; readonly pieces: readonly FootPiece[]; readonly total: number }
	/**
	 * No button: the pieces in the way, each with its lock, and how many more coins those for sale
	 * take, none where the coins pay for them. In the way are the pieces that no coins buy, and those
	 * for sale too where the coins don't pay for them all.
	 */
	| { readonly kind: 'blocked'; readonly pieces: readonly FootPiece[]; readonly missing: number };

/** What the foot offers on a tab: the look's, or the gesture picked's. */
export type ShopFoot =
	| Foot
	/** A gesture for sale, which the player's coins pay for: its price, and "Buy" for it. */
	| { readonly kind: 'buyGesture'; readonly piece: FootPiece; readonly price: number }
	/** Nothing to offer: a gesture that's the player's, or none picked. */
	| { readonly kind: 'none' };

const SAVE: Foot = { kind: 'save' };
const NONE: ShopFoot = { kind: 'none' };

/** The look's parts, in the picker's order: its body, each piece, then the color of all it wears. */
const partsOf = (character: Character): readonly Omit<FootPiece, 'lock'>[] => [
	{ item: `body:${character.body}`, name: COLOR_NAMES[character.body] },
	...PIECES.flatMap((piece) => {
		const choice = PIECE_CHOICES[piece].find(({ name }) => name === pieceOf(character, piece));
		return choice ? [{ item: `${piece}:${choice.name}`, name: choice.key }] : [];
	}),
	{ item: `accent:${character.accent}`, name: COLOR_NAMES[character.accent] },
];

/** What the foot offers for `character`, as `shop` says: without a shop, everything is the player's. */
export function footOf(shop: Shop | undefined, character: Character): Foot {
	const pieces = partsOf(character).flatMap((part) => {
		const lock = lockOf(shop, part.item);
		return lock ? [{ ...part, lock }] : [];
	});
	if (pieces.length === 0) return SAVE;
	const sold = pieces.filter(({ lock }) => lock.kind === 'price');
	const total = sold.reduce((sum, { lock }) => sum + (lock.kind === 'price' ? lock.price : 0), 0);
	const missing = Math.max(0, total - (shop?.coins ?? 0));
	if (missing > 0) return { kind: 'blocked', pieces, missing };
	if (sold.length < pieces.length) {
		return { kind: 'blocked', pieces: pieces.filter(({ lock }) => lock.kind !== 'price'), missing };
	}
	return { kind: 'buy', pieces, total };
}

/**
 * What the foot offers on `tab`, as `shop` says: the look's on a piece's tab, as `footOf` says it;
 * on the gestures', the one picked, `gesture`, as one more piece the player doesn't own, but "Buy"
 * alone, since a gesture is made rather than worn; and nothing where it's theirs, or none's picked.
 */
export function shopFoot(
	tab: ShopTab,
	shop: Shop | undefined,
	character: Character,
	gesture: PlazaGesture | undefined,
): ShopFoot {
	if (tab !== 'gestures') return footOf(shop, character);
	if (gesture === undefined) return NONE;
	const item = `gesture:${gesture}`;
	const lock = lockOf(shop, item);
	if (lock === undefined) return NONE;
	const piece: FootPiece = { item, name: GESTURE_WORDS[gesture], lock };
	if (lock.kind !== 'price') return { kind: 'blocked', pieces: [piece], missing: 0 };
	const missing = Math.max(0, lock.price - (shop?.coins ?? 0));
	return missing > 0
		? { kind: 'blocked', pieces: [piece], missing }
		: { kind: 'buyGesture', piece, price: lock.price };
}

/** The parts each tab picks, as the shop names their items' first half. */
const TAB_PARTS: Readonly<Record<ShopTab, readonly string[]>> = {
	colors: ['body', 'accent'],
	accessory: ['accessory'],
	face: ['face'],
	neck: ['neck'],
	pattern: ['pattern'],
	gestures: ['gesture'],
};

/**
 * Which of the foot's pieces that no coins buy it says how to get, so that it stays a line or two:
 * those of the tab that shows, which the player picked there, or else the first, in the foot's
 * order. The others keep their padlock on the foot's line, and say how they're had on their own tab.
 */
export function earnedToSay(tab: ShopTab, pieces: readonly FootPiece[]): readonly EarnedPiece[] {
	const earned = pieces.filter((piece): piece is EarnedPiece => piece.lock.kind !== 'price');
	const here = earned.filter(({ item }) => TAB_PARTS[tab].includes(item.split(':')[0] ?? ''));
	return here.length > 0 ? here : earned.slice(0, 1);
}

/** A piece that no coins buy. */
export type EarnedPiece = FootPiece & { readonly lock: EarnedLock };

/** What buying the pieces in turn came to. */
export type BoughtInTurn =
	/** Every one is bought. */
	| { readonly kind: 'bought' }
	/** It stopped before the next, as the look changed or the step went meanwhile. */
	| { readonly kind: 'stopped' }
	/** The first purchase that wasn't made, the ones before it kept. */
	| Exclude<Bought, { readonly kind: 'bought' }>;

export interface InTurn {
	/** Buys one item with the player's coins. */
	readonly buy: (item: string) => Promise<Bought>;
	/** A piece is bought: the shop as the server answered it, told even where it stops next. */
	readonly onBought: (shop: Shop) => void;
	/** Whether to stop before the next piece. */
	readonly stop: () => boolean;
}

/** Buys each of `pieces` in turn, until one isn't bought: what's bought stays bought. */
export async function buyInTurn(
	pieces: readonly Pick<FootPiece, 'item'>[],
	{ buy, onBought, stop }: InTurn,
): Promise<BoughtInTurn> {
	for (const { item } of pieces) {
		if (stop()) return { kind: 'stopped' };
		const answer = await buy(item);
		if (answer.kind !== 'bought') return answer;
		onBought(answer.shop);
	}
	return { kind: 'bought' };
}
