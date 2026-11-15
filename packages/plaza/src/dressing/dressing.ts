// A dressing of the table, as data: what it puts on and around the table for a game, the plaza's
// mood while it's on, and which few of its props the lowest tier keeps; and where each prop stands,
// worked out from the table's layout and its seats.
import type * as THREE from 'three';
import type { Spot } from '../layout';
import { onTable, TABLE, type OnTable } from '../layout';
import type { SceneKit } from '../sceneKit';

/** How the plaza's light and sky turn while a dressing is on. */
export interface Mood {
	/** The plaza's light, the sky's and the sun's, as a share of its own: 1 keeps it. */
	readonly light: number;
	/** How far the sky turns toward night, from 0, as it is, to 1: darker, its stars brighter. */
	readonly night: number;
}

/** The plaza as it is, with no dressing on. */
export const PLAIN: Mood = { light: 1, night: 0 };

/** Where a dressing's prop stands. */
export type Place =
	/** On the table's top at `on`, turned `turn` radians from the way its curve runs there. */
	| { readonly kind: 'top'; readonly on: OnTable; readonly turn?: number }
	/**
	 * On the table's top before each of its seats, one each: `out` metres from the middle of its
	 * top, as `OnTable` counts them, and `along` metres along its curve from the seat's own line,
	 * toward +x round it, turned `turn` radians from the way its curve runs there.
	 */
	| {
			readonly kind: 'seats';
			readonly out: number;
			readonly along?: number;
			readonly turn?: number;
	  }
	/** At (x, y, z) in the plaza, turned `turn` radians round the vertical. */
	| {
			readonly kind: 'at';
			readonly x: number;
			readonly y: number;
			readonly z: number;
			readonly turn?: number;
	  };

export interface DressingProp {
	/**
	 * Builds the prop round the origin, which goes where it's placed: its foot, or what it hangs or
	 * shines from. The height it sets on what it returns is kept, over where it's placed, and its
	 * place across is not. A prop at each seat is given the seat's place among the table's seats.
	 * What it builds that moves goes on `kit.onFrame`, and is marked as moving (`dynamic`).
	 */
	readonly build: (kit: SceneKit, seat: number) => THREE.Object3D;
	readonly place: Place;
	/** Kept on the lowest quality tier, which keeps a dressing to its few props. */
	readonly few?: boolean;
}

export interface Dressing {
	/** The plaza's mood while it's on: as it is when left out. */
	readonly mood?: Mood;
	readonly props: readonly DressingProp[];
}

/** Where one prop stands: at (x, y, z), turned `turn` radians round the vertical. */
export interface Placed {
	readonly x: number;
	readonly y: number;
	readonly z: number;
	readonly turn: number;
	/** The seat's place among the table's seats, for a prop at each seat; 0 for any other. */
	readonly seat: number;
}

const DEG = Math.PI / 180;

/** How far round from the table's middle `seat` sits, in degrees, toward +x: as `OnTable` counts. */
export function roundOf(seat: Spot): number {
	const angle = Math.atan2(seat.z - TABLE.centre.z, seat.x - TABLE.centre.x) / DEG;
	// Into (-180, 180] round the middle.
	return ((((angle - TABLE.middle + 180) % 360) + 360) % 360) - 180;
}

/** A spot on the table's top, as a prop standing there is placed. */
function onTop(on: OnTable, turn: number, seat: number): Placed {
	const { x, z } = onTable(on);
	return { x, y: TABLE.top, z, turn: turn - on.round * DEG, seat };
}

/** Where a prop placed as `place` says stands: once, or before each of `seats`, in their order. */
export function placesOf(place: Place, seats: readonly Spot[]): Placed[] {
	switch (place.kind) {
		case 'top':
			return [onTop(place.on, place.turn ?? 0, 0)];
		case 'seats':
			return seats.map((seat, i) => {
				const out = place.out;
				// `along` as degrees round the curve where the prop stands.
				const round = roundOf(seat) + (place.along ?? 0) / (TABLE.radius + out) / DEG;
				return onTop({ round, out }, place.turn ?? 0, i);
			});
		case 'at':
			return [{ x: place.x, y: place.y, z: place.z, turn: place.turn ?? 0, seat: 0 }];
	}
}
