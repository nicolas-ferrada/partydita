// What the check runs in the page, through the browser's debugging protocol, so the page's CSP
// doesn't apply: a probe set up before the page's own code, which keeps every long task, when each
// milestone was first drawn, and the WebGL renderers three.js announces to its developer tools,
// timing the plaza's frames while asked to; and the reads of what it kept. Each function is
// self-contained, since Playwright runs its source in the page, and the tools are typed without
// the DOM, so the page's globals are typed here as far as they're used.

/** A task that held the page's main thread for over 50 ms, as the browser reports it. */
export interface LongTask {
	/** Milliseconds from the navigation's start. */
	readonly start: number;
	readonly duration: number;
}

/** A three.js texture, as far as the leak on purpose uses one. */
interface Texture {
	readonly constructor: new (image: unknown) => Texture;
	/** Set, it has the renderer upload the texture's image. */
	needsUpdate: boolean;
}

/** A point in three.js, as far as the probe projects one. */
interface Vector {
	readonly x: number;
	readonly y: number;
	readonly z: number;
	clone(): Vector;
	project(camera: unknown): Vector;
}

/** A three.js object in a scene, as far as the probe looks into one. */
interface SceneObject {
	readonly material?:
		{ readonly map?: Texture | null } | readonly { readonly map?: Texture | null }[];
	readonly position: Vector;
	readonly parent: SceneObject | null;
	traverse(callback: (object: SceneObject) => void): void;
	getObjectByName(name: string): SceneObject | undefined;
}

/** What three.js's WebGL renderer says of itself, as far as the probe reads it. */
interface Renderer {
	readonly isWebGLRenderer?: boolean;
	readonly domElement: { closest(selector: string): unknown };
	readonly info: {
		readonly memory: { readonly geometries: number; readonly textures: number };
		readonly programs: readonly unknown[] | null;
	};
	render(scene: SceneObject, camera: unknown): void;
	getContext(): { isContextLost(): boolean };
	initTexture(texture: Texture): void;
}

/** What the probe keeps in the page. */
interface Probe {
	readonly longTasks: LongTask[];
	/** When each milestone was first drawn, in milliseconds from the navigation's start. */
	readonly shown: Record<string, number>;
	/**
	 * Held weakly, so that the probe never keeps alive a renderer the page let go of, which would
	 * count in the heap it measures as a leak of the page's.
	 */
	readonly renderers: WeakRef<Renderer>[];
	/** The scene the plaza drew last, and the camera it drew it with. */
	plazaScene: SceneObject | undefined;
	plazaCamera: unknown;
	/** The time of each frame the plaza drew since the check asked, or undefined while it doesn't. */
	frames: number[] | undefined;
	/** What the leak on purpose keeps. */
	readonly leaked: unknown[];
}

interface Entry {
	readonly startTime: number;
	readonly duration: number;
}

interface ProbeGlobals {
	perfProbe?: Probe;
	__THREE_DEVTOOLS__?: unknown;
	readonly document: {
		querySelector(selector: string): {
			checkVisibility(): boolean;
			getBoundingClientRect(): {
				readonly left: number;
				readonly top: number;
				readonly width: number;
				readonly height: number;
			};
		} | null;
		elementFromPoint(x: number, y: number): unknown;
		createElement(name: 'canvas'): unknown;
		readonly timeline: { readonly currentTime: number | null };
	};
	readonly performance: { now(): number };
	requestAnimationFrame(callback: () => void): number;
	setTimeout(callback: () => void, ms: number): number;
	readonly EventTarget: new () => {
		addEventListener(type: string, listener: (event: { readonly detail: unknown }) => void): void;
	};
	readonly PerformanceObserver: new (
		callback: (list: { getEntries(): readonly Entry[] }) => void,
	) => { observe(options: { type: string; buffered: boolean }): void };
	readonly MutationObserver: new (callback: () => void) => {
		observe(
			target: unknown,
			options: { subtree: boolean; childList: boolean; attributes: boolean },
		): void;
		disconnect(): void;
	};
}

/**
 * Sets up the probe, before the page's own code. `milestones` names a selector for each moment to
 * time, such as the first screen: the moment is when the frame its element first shows in is
 * drawn. `plazaHost` is the plaza's host, which holds its canvas.
 */
export function startProbe({
	milestones,
	plazaHost,
}: {
	milestones: Readonly<Record<string, string>>;
	plazaHost: string;
}): void {
	const page = globalThis as unknown as ProbeGlobals;
	const probe: Probe = {
		longTasks: [],
		shown: {},
		renderers: [],
		plazaScene: undefined,
		plazaCamera: undefined,
		frames: undefined,
		leaked: [],
	};
	page.perfProbe = probe;

	new page.PerformanceObserver((list) => {
		for (const { startTime, duration } of list.getEntries()) {
			probe.longTasks.push({ start: startTime, duration });
		}
	}).observe({ type: 'longtask', buffered: true });

	const pending = new Set(Object.keys(milestones));
	const look = (): void => {
		for (const name of pending) {
			const element = page.document.querySelector(milestones[name] ?? '');
			if (!element?.checkVisibility()) continue;
			pending.delete(name);
			// Shown in the next frame: the first task after it comes once it's drawn.
			page.requestAnimationFrame(() => {
				page.setTimeout(() => {
					probe.shown[name] = page.performance.now();
				}, 0);
			});
		}
		if (pending.size === 0) observer.disconnect();
	};
	const observer = new page.MutationObserver(look);
	if (pending.size > 0) {
		observer.observe(page.document, { subtree: true, childList: true, attributes: true });
	}

	// three.js announces each renderer it creates to its developer tools, when they're there.
	const devtools = new page.EventTarget();
	devtools.addEventListener('observe', ({ detail }) => {
		const renderer = detail as Renderer;
		if (renderer.isWebGLRenderer !== true) return;
		probe.renderers.push(new WeakRef(renderer));
		const render = renderer.render.bind(renderer);
		renderer.render = (scene, camera) => {
			render(scene, camera);
			if (!renderer.domElement.closest(plazaHost)) return;
			probe.plazaScene = scene;
			probe.plazaCamera = camera;
			const { frames } = probe;
			const now = page.document.timeline.currentTime;
			// One time per frame: the animation frame's own.
			if (frames && now !== null && frames.at(-1) !== now) frames.push(now);
		};
	});
	page.__THREE_DEVTOOLS__ = devtools;
}

/**
 * Hides any controller plugged into the machine from the page, before its own code: the app would
 * read it every frame, and the machine's own would weigh on the numbers.
 */
export function hideGamepads(): void {
	const page = globalThis as unknown as { readonly Navigator: { readonly prototype: object } };
	Object.defineProperty(page.Navigator.prototype, 'getGamepads', {
		configurable: true,
		value: () => [null, null, null, null],
	});
}

/** Every long task since the navigation's start, and when each milestone was first drawn. */
export function readTimings(): { longTasks: LongTask[]; shown: Record<string, number> } {
	const probe = (globalThis as unknown as ProbeGlobals).perfProbe;
	return { longTasks: probe?.longTasks ?? [], shown: probe?.shown ?? {} };
}

/** Starts timing the plaza's frames, afresh. */
export function startFrames(): void {
	const probe = (globalThis as unknown as ProbeGlobals).perfProbe;
	if (probe) probe.frames = [];
}

/** Stops timing the plaza's frames, and gives the time of each one drawn since it started. */
export function stopFrames(): number[] {
	const probe = (globalThis as unknown as ProbeGlobals).perfProbe;
	const frames = probe?.frames ?? [];
	if (probe) probe.frames = undefined;
	return frames;
}

/** What the 3D plaza holds on the graphics card, as three.js counts it. */
export interface WebGLCounts {
	readonly programs: number;
	readonly textures: number;
	readonly geometries: number;
	/** three.js's renderers whose context is still there, the plaza's and any other, as portraits'. */
	readonly renderers: number;
}

/** What the plaza's renderer holds, or null while there's no plaza drawing. */
export function readWebGL(plazaHost: string): WebGLCounts | null {
	const renderers = (globalThis as unknown as ProbeGlobals).perfProbe?.renderers ?? [];
	const alive = renderers
		.map((held) => held.deref())
		.filter(
			(renderer): renderer is Renderer =>
				renderer !== undefined && !renderer.getContext().isContextLost(),
		);
	const plaza = alive.find((renderer) => renderer.domElement.closest(plazaHost));
	if (!plaza) return null;
	return {
		programs: plaza.info.programs?.length ?? 0,
		textures: plaza.info.memory.textures,
		geometries: plaza.info.memory.geometries,
		renderers: alive.length,
	};
}

/**
 * Leaks on purpose, to see the check fail on a leak: it keeps a hundred thousand numbers, and puts a new
 * texture on the plaza's graphics card that nothing ever disposes of.
 */
export function leakOnPurpose(plazaHost: string): void {
	const page = globalThis as unknown as ProbeGlobals;
	const probe = page.perfProbe;
	if (!probe) return;
	probe.leaked.push(Array.from({ length: 100_000 }, (_, i) => i + 0.5));
	const plaza = probe.renderers
		.map((held) => held.deref())
		.find(
			(renderer) =>
				renderer !== undefined &&
				!renderer.getContext().isContextLost() &&
				renderer.domElement.closest(plazaHost),
		);
	let texture: Texture | undefined;
	probe.plazaScene?.traverse(({ material }) => {
		for (const each of Array.isArray(material) ? material : [material]) {
			texture ??= each?.map ?? undefined;
		}
	});
	if (!plaza || !texture) return;
	const leaked = new texture.constructor(page.document.createElement('canvas'));
	leaked.needsUpdate = true;
	probe.leaked.push(leaked);
	plaza.initTexture(leaked);
}

/** Where the plaza's ball is on the ground, or null while it isn't in the plaza yet. */
export function readBall(): { x: number; z: number } | null {
	const scene = (globalThis as unknown as ProbeGlobals).perfProbe?.plazaScene;
	const ball = scene?.getObjectByName('ball');
	return ball?.parent ? { x: ball.position.x, z: ball.position.z } : null;
}

/**
 * Where the plaza's ball shows on the page, in CSS pixels, or null while it doesn't, or while
 * something over the plaza's canvas covers it there.
 */
export function ballOnPage(plazaHost: string): { x: number; y: number } | null {
	const page = globalThis as unknown as ProbeGlobals;
	const ball = page.perfProbe?.plazaScene?.getObjectByName('ball');
	const camera = page.perfProbe?.plazaCamera;
	const canvas = page.document.querySelector(`${plazaHost} canvas`);
	if (!ball?.parent || camera === undefined || !canvas) return null;
	const at = ball.position.clone().project(camera);
	if (Math.abs(at.x) > 0.95 || Math.abs(at.y) > 0.95 || at.z > 1) return null;
	const rect = canvas.getBoundingClientRect();
	const x = rect.left + ((at.x + 1) / 2) * rect.width;
	const y = rect.top + ((1 - at.y) / 2) * rect.height;
	return page.document.elementFromPoint(x, y) === canvas ? { x, y } : null;
}

/**
 * A point on the plaza's canvas, in CSS pixels, the way the ball lies from its middle, kept within
 * the part of it that the page's controls leave clear, for a click there to walk the player its way;
 * or null while there's no ball.
 */
export function towardBall(plazaHost: string): { x: number; y: number } | null {
	const page = globalThis as unknown as ProbeGlobals;
	const ball = page.perfProbe?.plazaScene?.getObjectByName('ball');
	const camera = page.perfProbe?.plazaCamera;
	const canvas = page.document.querySelector(`${plazaHost} canvas`);
	if (!ball?.parent || camera === undefined || !canvas) return null;
	const at = ball.position.clone().project(camera);
	// Behind the camera, a projection points the other way.
	const ahead = at.z <= 1 ? 1 : -1;
	const x = Math.max(-0.85, Math.min(0.85, at.x * ahead));
	const y = Math.max(-0.55, Math.min(0.4, at.y * ahead));
	const rect = canvas.getBoundingClientRect();
	return { x: rect.left + ((x + 1) / 2) * rect.width, y: rect.top + ((1 - y) / 2) * rect.height };
}
