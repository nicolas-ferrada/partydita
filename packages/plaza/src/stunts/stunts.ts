// The plaza's stunts, a piece of its own fetched after the plaza's first frame: what plays them on
// the characters, what they draw besides, and their sounds, each played through the page's sound as
// a stunt reaches it, its files fetched as the piece comes.
import type * as THREE from 'three';
import type { Avatars } from '../avatars/avatars';
import type { NavGrid } from '../nav/grid';
import type { Tier } from '../quality/tiers';
import type { SceneKit } from '../sceneKit';
import type { PlazaSound } from '../sound';
import { buildStuntEffects } from './effects';
import type { StuntName } from './list';
import type { StuntSound } from './motion';
import { createStuntPlayer, type StuntPlayer } from './play';
import { routeBack } from './route';

/** Each sound's file, by its name. */
const SOUND_FILES: Readonly<Record<StuntSound, string>> = {
	whoosh: new URL('./sounds/whoosh.mp3', import.meta.url).href,
	splash: new URL('./sounds/splash.mp3', import.meta.url).href,
	thud: new URL('./sounds/thud.mp3', import.meta.url).href,
	zap: new URL('./sounds/zap.mp3', import.meta.url).href,
	whistle: new URL('./sounds/whistle.mp3', import.meta.url).href,
	boing: new URL('./sounds/boing.mp3', import.meta.url).href,
	splat: new URL('./sounds/splat.mp3', import.meta.url).href,
	chirp: new URL('./sounds/chirp.mp3', import.meta.url).href,
	rustle: new URL('./sounds/rustle.mp3', import.meta.url).href,
	fall: new URL('./sounds/fall.mp3', import.meta.url).href,
	bonk: new URL('./sounds/bonk.mp3', import.meta.url).href,
	crack: new URL('./sounds/crack.mp3', import.meta.url).href,
};

/**
 * Each sound's gain under the player's volume, from 0 to 1: under the games' own, which say what the
 * stunt is about, the whoosh, the whistles and the tumbleweed's rustle the softest.
 */
const SOUND_GAINS: Readonly<Record<StuntSound, number>> = {
	whoosh: 0.5,
	splash: 0.75,
	thud: 0.7,
	zap: 0.7,
	whistle: 0.55,
	boing: 0.7,
	splat: 0.75,
	chirp: 0.6,
	rustle: 0.45,
	fall: 0.5,
	bonk: 0.75,
	crack: 0.7,
};

export interface StuntsOptions {
	readonly kit: SceneKit;
	readonly avatars: Pick<Avatars, 'overlay' | 'poseOf'>;
	/** The ground's height at (x, z). */
	readonly ground: (x: number, z: number) => number;
	/** The page's sound, or none for silence. */
	readonly sound: PlazaSound | undefined;
	/** Where the camera stands, which a flash turns to: kept up to date. */
	readonly eye: { readonly x: number; readonly z: number };
	/** The quality tier it draws at first. */
	readonly tier: Tier;
	/** Told the stunts playing, by name, whenever that changes. */
	readonly onChange: (names: readonly StuntName[]) => void;
	/** The ground the crowd walks, whose ways a launch runs back along. */
	readonly grid: Pick<NavGrid, 'isFree' | 'nearestFree' | 'findPath'>;
}

export interface Stunts extends Pick<StuntPlayer, 'play' | 'endAll' | 'playing'> {
	/** What they draw besides the characters, to put in the scene. */
	readonly object: THREE.Object3D;
	/** Draws as `tier` says. */
	setTier(tier: Tier): void;
}

export function createStunts({
	kit,
	avatars,
	ground,
	sound,
	eye,
	tier,
	onChange,
	grid,
}: StuntsOptions): Stunts {
	const player = createStuntPlayer({
		overlay: (avatar, over) => avatars.overlay(avatar, over),
		ground,
		still: kit.reducedMotion,
		sound: (name) => sound?.play(SOUND_FILES[name], SOUND_GAINS[name]),
		onChange,
		route: (from, to) => routeBack(grid, from, to),
	});
	sound?.load(Object.values(SOUND_FILES));
	const effects = buildStuntEffects(kit, tier);
	const poseOf = (avatar: number) => avatars.poseOf(avatar);
	// Whether the effects drew anything on the last frame: with none then nor now, nothing to do.
	let drew = false;
	// After the avatars' own, so that each stunt's effects follow its character as drawn this frame.
	kit.onFrame((dt) => {
		player.step(dt);
		if (!drew && player.playing.length === 0) return;
		effects.update(player.playing, poseOf, eye);
		drew = player.playing.length > 0;
	});
	return {
		object: effects.object,
		play: (ids, move, within, how) => player.play(ids, move, within, how),
		endAll: () => player.endAll(),
		playing: player.playing,
		setTier: (next) => effects.setTier(next),
	};
}
