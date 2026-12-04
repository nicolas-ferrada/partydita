// A season's dressing in one plaza, a chunk of its own that the plaza loads as it's built, only on a
// day with a season, and whose first pieces its first frame waits for a while: each piece built when
// it's first shown, as the plaza's props are and merged as they are, hidden on a tier that doesn't
// keep it, and let go once its season or its hour is over.
import * as THREE from 'three';
import { disposeApart } from '../dispose';
import { isHull } from '../kit/marks';
import { mergeStatic } from '../merge';
import { TIERS, type Tier } from '../quality/tiers';
import type { SceneKit, Ticker } from '../sceneKit';
import type { Sky } from '../world/sky';
import { buildFireworks } from './pieces/fireworks';
import { buildGifts } from './pieces/gifts';
import { buildLights } from './pieces/lights';
import { buildTree } from './pieces/tree';
import type { Piece, SeasonPiece } from './seasons';

export interface DressOptions {
	readonly kit: SceneKit;
	/** The plaza's scene, whose shared materials and textures stay when a piece goes. */
	readonly scene: THREE.Scene;
	/** Where the pieces go in it. */
	readonly parent: THREE.Object3D;
	readonly sky: Sky;
	/** Called between two parts of the work, where the page may take a turn. */
	readonly pause: () => Promise<void>;
}

export interface Dress {
	/**
	 * Shows `pieces` from now on: builds, one after another, those it hasn't yet that the tier keeps,
	 * and lets go of those it showed that aren't among them.
	 */
	show(pieces: readonly SeasonPiece[]): void;
	/**
	 * Draws at `tier` from now on: the lowest shows only the pieces it keeps, and builds no other, and
	 * the pieces' ink lines show as the tier's outlines do.
	 */
	setTier(tier: Tier): void;
	/** Moves what moves in the pieces shown, at the plaza's clock. */
	step(dt: number, time: number): void;
	/** Settles once what's asked of it is built. */
	readonly settled: () => Promise<void>;
	/** Lets every piece go. Nothing is built afterwards. */
	dispose(): void;
}

/** A piece as built. */
interface Built {
	show(on: boolean, outlines: boolean): void;
	step(dt: number, time: number): void;
	dispose(): void;
}

/** The lowest tier, which keeps only the pieces marked for it. */
const LOWEST: Tier = 'low';

export function createDress({ kit, scene, parent, sky, pause }: DressOptions): Dress {
	const built = new Map<SeasonPiece, Built>();
	let wanted: readonly SeasonPiece[] = [];
	let tier: Tier = 'high';
	let disposed = false;
	let work: Promise<void> = Promise.resolve();

	const keeps = (piece: SeasonPiece): boolean => tier !== LOWEST || piece.low;
	const showing = (piece: SeasonPiece): boolean => !disposed && wanted.includes(piece);

	/** Builds `piece` into a group of its own, merged, and puts it in the plaza. */
	const build3d = async (piece: Exclude<Piece, { kind: 'sky' }>): Promise<Built> => {
		const group = new THREE.Group();
		const tickers: Ticker[] = [];
		const own: SceneKit = { ...kit, onFrame: (ticker) => tickers.push(ticker) };
		if (piece.kind === 'tree') buildTree(own, group, piece.at, piece.colors);
		else if (piece.kind === 'gifts') buildGifts(own, group, piece.at, piece.turn);
		else if (piece.kind === 'lights') buildLights(own, group, piece.over, piece.colors);
		else buildFireworks(own, group, piece.colors);
		await mergeStatic(group, kit, pause);
		const hulls: THREE.Object3D[] = [];
		group.traverse((object) => {
			if (isHull(object)) hulls.push(object);
		});
		parent.add(group);
		return {
			show(on, outlines) {
				group.visible = on;
				for (const hull of hulls) hull.visible = outlines;
			},
			step(dt, time) {
				if (group.visible) for (const ticker of tickers) ticker(dt, time);
			},
			dispose() {
				group.removeFromParent();
				disposeApart(group, scene);
			},
		};
	};

	const build = async ({ piece }: SeasonPiece): Promise<Built> => {
		if (piece.kind !== 'sky') return build3d(piece);
		const { tint } = piece;
		return {
			show: (on) => sky.tint(on ? tint : null),
			step: () => {},
			dispose: () => sky.tint(null),
		};
	};

	/** Puts every piece built as `wanted` and the tier say, and builds those missing. */
	const sync = (): void => {
		for (const [piece, done] of built) {
			if (showing(piece)) continue;
			done.dispose();
			built.delete(piece);
		}
		const { outlines } = TIERS[tier];
		for (const [piece, done] of built) done.show(keeps(piece), outlines);
		work = work
			.then(async () => {
				for (const piece of wanted) {
					if (!showing(piece) || built.has(piece) || !keeps(piece)) continue;
					await pause();
					const done = await build(piece);
					// Gone while it was built: it goes at once.
					if (!showing(piece) || built.has(piece)) {
						done.dispose();
						continue;
					}
					built.set(piece, done);
					done.show(keeps(piece), TIERS[tier].outlines);
				}
			})
			.catch((error: unknown) => {
				// The plaza goes on undressed. The reason helps whoever tests, and holds nothing of the player.
				console.warn('The plaza could not dress for the season:', error);
			});
	};

	return {
		show(pieces) {
			if (disposed) return;
			wanted = pieces;
			sync();
		},
		setTier(next) {
			if (disposed || next === tier) return;
			tier = next;
			sync();
		},
		step(dt, time) {
			for (const done of built.values()) done.step(dt, time);
		},
		settled: () => work,
		dispose() {
			if (disposed) return;
			disposed = true;
			for (const done of built.values()) done.dispose();
			built.clear();
		},
	};
}
