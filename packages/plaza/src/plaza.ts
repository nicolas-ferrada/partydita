// One plaza in a host element: its renderer and canvas, its world, its avatars and camera, the loop
// that draws it, and freeing all of it again.
import * as THREE from 'three';
import { buildAvatars } from './avatars/avatars';
import { createClock } from './clock';
import { disposeScene } from './dispose';
import { createFrameMeter } from './frameMeter';
import { createMaterials } from './kit/materials';
import { createSharedTextures } from './kit/sharedTextures';
import { loadLateTextures } from './lateTextures';
import { browserScheduler, createLoop } from './loop';
import { createOutline } from './outline';
import { overviewShot } from './overview';
import { createRetess } from './retess';
import type { SceneKit, Ticker } from './sceneKit';
import { applyShot } from './shot';
import { thickFor } from './thickness';
import { buildWorld } from './world';

/** Phones look blurry at 1× and gain nothing visible past 2×, which costs four times the pixels. */
const MAX_PIXEL_RATIO = 2;

export interface PlazaOptions {
	/**
	 * Keeps still what moves only for show, keeps walkers from strolling and makes the avatars'
	 * idle sways smaller. Read from the browser's preference when left out.
	 */
	readonly reducedMotion?: boolean;
	/** How many local walkers stroll the plaza besides the player, to check its budget by hand. */
	readonly walkers?: number;
}

export interface PlazaStats {
	/** Frames drawn since the plaza was created. */
	readonly framesDrawn: number;
	/** Frames drawn in the last second. */
	readonly fps: number;
}

export interface Plaza {
	stats(): PlazaStats;
	/** Draws a frame on every screen refresh. The plaza starts drawing on its own. */
	start(): void;
	/** Draws nothing until it starts again, and then goes on from where it was. */
	stop(): void;
	/** Stops, removes the canvas and frees every GPU resource. The plaza can't be used afterwards. */
	dispose(): void;
}

const nextFrame = (): Promise<void> =>
	new Promise((resolve) => {
		requestAnimationFrame(() => resolve());
	});

/**
 * Creates the plaza in `host`, which its canvas fills and follows when resized, and draws the
 * whole plaza's overview. It resolves once the first frame is drawn, and rejects, leaving nothing
 * behind, if the plaza can't start, such as on a device without WebGL2.
 */
export async function createPlaza(host: HTMLElement, options: PlazaOptions = {}): Promise<Plaza> {
	const reducedMotion =
		options.reducedMotion ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const renderer = new THREE.WebGLRenderer({
		antialias: true,
		powerPreference: 'high-performance',
	});
	const canvas = renderer.domElement;
	const scene = new THREE.Scene();
	let disposed = false;
	const free = (): void => {
		disposed = true;
		disposeScene(scene);
		renderer.dispose();
		renderer.forceContextLoss();
		canvas.remove();
	};
	try {
		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = THREE.PCFShadowMap;
		canvas.style.display = 'block';
		canvas.style.width = '100%';
		canvas.style.height = '100%';
		host.append(canvas);

		const root = new THREE.Group();
		scene.add(root);
		const tickers: Ticker[] = [];
		const kit: SceneKit = {
			materials: createMaterials(),
			textures: createSharedTextures(),
			outline: createOutline(),
			retess: createRetess(),
			onFrame: (ticker) => tickers.push(ticker),
			reducedMotion,
		};
		const world = buildWorld(kit, scene, root);
		const avatars = buildAvatars(kit, root, options.walkers ?? 0);
		const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
		const clock = createClock();
		const meter = createFrameMeter();

		let width = 0;
		let height = 0;
		/** Follows the host's size and the screen's density; says whether anything changed. */
		const resize = (): boolean => {
			const w = Math.max(1, Math.round(host.clientWidth));
			const h = Math.max(1, Math.round(host.clientHeight));
			const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
			if (w === width && h === height && ratio === renderer.getPixelRatio()) return false;
			width = w;
			height = h;
			renderer.setPixelRatio(ratio);
			renderer.setSize(w, h, false);
			applyShot(camera, overviewShot(w / h), w / h);
			avatars.frame(camera, h);
			world.sky.resize(w, h);
			kit.outline.scale.value = thickFor(h);
			return true;
		};
		const draw = (now: number): void => {
			const { dt, time } = clock.tick(now);
			for (const ticker of tickers) ticker(dt, time);
			renderer.render(scene, camera);
			meter.record(now);
		};

		resize();
		// Compiled before the first frame, so the lights are set up before the first shadow pass:
		// otherwise three.js compiles the shadow programs twice.
		renderer.compile(scene, camera);
		draw(performance.now());
		await nextFrame();

		const loop = createLoop(draw, browserScheduler);
		// A resized canvas is cleared, so it's drawn again at once rather than show a blank frame.
		const observer = new ResizeObserver(() => {
			if (resize() && loop.running) draw(performance.now());
		});
		observer.observe(host);
		loop.start();
		void loadLateTextures(world, () => !disposed);

		return {
			stats: () => {
				const now = performance.now();
				return { framesDrawn: meter.drawn, fps: meter.perSecond(now) };
			},
			start: () => {
				if (!disposed) loop.start();
			},
			stop: () => {
				loop.stop();
				clock.pause();
			},
			dispose: () => {
				if (disposed) return;
				loop.stop();
				observer.disconnect();
				free();
			},
		};
	} catch (error) {
		free();
		throw error;
	}
}
