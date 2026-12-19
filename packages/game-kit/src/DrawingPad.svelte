<script lang="ts">
	// The square a player draws on. A finger, the mouse or a stylus draws a stroke from its press until
	// it's let go, in the ink and thickness picked, or erases; with the bucket, its press fills the
	// closed area under it in the ink, and a drag draws nothing. The arrows or a gamepad's d-pad move a
	// pen of the pad's own, which draws while Space, Enter or A is held, or fills where they're
	// pressed. Each stroke, once done, goes to whoever holds the drawing, thinned out; the pad paints
	// the drawing it's given, and only the stroke being drawn of its own. It takes the biggest square
	// its place has, and paints at the screen's pixels up to twice the page's: plenty for a doodle, and
	// lighter on a cheap phone. The page doesn't scroll, zoom or open a menu under a finger on it.
	import { PAD_PRESS, PAD_RELEASE, type PadButton } from '@partydita/ui';
	import { zoomOf } from '@partydita/ui/zoom';
	import { untrack } from 'svelte';
	import { CURSOR_START, type Direction, directionOfKey, isPenKey, stepped } from './draw/cursor';
	import {
		type Box,
		type Drawing,
		INKS,
		movedFrom,
		PAPER,
		SIDE,
		type Stroke,
		unitsAt,
		widthOf,
	} from './draw/drawing';
	import { createFills } from './draw/fills';
	import { paintAt, paintDrawing, paintStroke } from './draw/paint';
	import { simplify } from './draw/simplify';
	import { type DrawTool, styleOf } from './draw/tool';

	let {
		drawing,
		ink,
		thickness,
		tool,
		label,
		disabled = false,
		oncommit,
	}: {
		/** What's drawn so far, which the pad paints. */
		drawing: Drawing;
		/** The ink and the thickness of the next stroke, by their index (`INKS`, `THICKNESSES`). */
		ink: number;
		thickness: number;
		/** Whether the next press draws, erases or fills. */
		tool: DrawTool;
		/** The pad's name for screen readers, with how to draw on it. */
		label: string;
		/** Whether it takes no stroke, as while it replays. */
		disabled?: boolean;
		/** A stroke the player finished. */
		oncommit: (stroke: Stroke) => void;
	} = $props();

	// The most screen pixels the pad paints for each of the page's.
	const MOST_RATIO = 2;
	// Who draws the stroke being drawn, when it isn't a pointer: the keys or a gamepad.
	const KEYS = 'keys';

	interface Live {
		readonly by: number | typeof KEYS;
		readonly style: Pick<Stroke, 'ink' | 'thickness' | 'eraser'>;
		readonly points: number[];
		readonly started: number;
	}

	let side = $state(0);
	let base: CanvasRenderingContext2D | null = null;
	let live: CanvasRenderingContext2D | null = null;
	let painted: Drawing = [];
	// The fills' areas, kept while the strokes before each stay the same.
	const fills = createFills();
	$effect(() => () => fills.clear());
	let stroke: Live | undefined;
	// Where the pointer's square sits on the screen, read as a stroke starts.
	let box: Box = { left: 0, top: 0, width: 1, height: 1 };
	// The pad's own pen, which shows while the keys or a gamepad drew last and the pad has the focus.
	let cursor: [number, number] = [...CURSOR_START];
	let keyed = false;
	let focused = false;
	let frame = 0;

	// The biggest square the place has: its width where its height isn't set.
	const fit = (place: HTMLElement): (() => void) => {
		const observer = new ResizeObserver(([entry]) => {
			if (!entry) return;
			const { width, height } = entry.contentRect;
			side = Math.floor(height > 0 ? Math.min(width, height) : width);
		});
		observer.observe(place);
		return () => observer.disconnect();
	};

	/** A canvas at the pad's size, its transform mapping the square's units onto its pixels. */
	function sized(canvas: HTMLCanvasElement, pixels: number): CanvasRenderingContext2D | null {
		const context = canvas.getContext('2d');
		if (!context) return null;
		const ratio = Math.min(MOST_RATIO, (window.devicePixelRatio || 1) * zoomOf(canvas));
		canvas.width = Math.round(pixels * ratio);
		canvas.height = canvas.width;
		context.setTransform(canvas.width / SIDE, 0, 0, canvas.width / SIDE, 0, 0);
		return context;
	}

	let baseCanvas = $state<HTMLCanvasElement>();
	let liveCanvas = $state<HTMLCanvasElement>();

	$effect(() => {
		if (side <= 0 || !baseCanvas || !liveCanvas) return;
		base = sized(baseCanvas, side);
		live = sized(liveCanvas, side);
		untrack(() => {
			painted = [];
			paintBase(drawing);
			paintLive();
		});
	});

	$effect(() => {
		const next = drawing;
		untrack(() => paintBase(next));
	});

	/** The drawing on the base, only its new stroke where it's the one before with one more. */
	function paintBase(next: Drawing): void {
		if (!base) return;
		const last = next[next.length - 1];
		const grown =
			next.length === painted.length + 1 && painted.every((each, i) => each === next[i]);
		if (grown && last) paintAt(base, next, next.length - 1, fills);
		else paintDrawing(base, next, fills);
		painted = next;
	}

	function paintLive(): void {
		frame = 0;
		if (!live) return;
		live.clearRect(0, 0, SIDE, SIDE);
		if (stroke) paintStroke(live, strokeOf(stroke, 0));
		if (keyed && focused && !disabled) {
			// The pen as a ring as wide as its stroke, dark inside a light one, to show on any ink.
			const width = widthOf({ ...currentStyle(), points: cursor, ms: 0 });
			for (const [color, line] of [
				[PAPER, 6],
				[INKS[0].color, 2],
			] as const) {
				live.beginPath();
				live.arc(cursor[0], cursor[1], Math.max(width / 2, 4), 0, Math.PI * 2);
				live.lineWidth = line;
				live.strokeStyle = color;
				live.stroke();
			}
		}
	}

	function schedule(): void {
		if (frame === 0) frame = requestAnimationFrame(paintLive);
	}

	$effect(() => () => cancelAnimationFrame(frame));

	const currentStyle = (): Live['style'] => styleOf(tool, ink, thickness);

	const strokeOf = (from: Live, ms: number): Stroke => ({ ...from.style, points: from.points, ms });

	function begin(by: Live['by'], [x, y]: readonly [number, number]): void {
		stroke = { by, style: currentStyle(), points: [x, y], started: performance.now() };
		schedule();
	}

	function add(x: number, y: number): void {
		if (stroke && movedFrom(stroke.points, x, y)) stroke.points.push(x, y);
	}

	/** A fill where the player pressed, at once: it's done as it lands. */
	function fill([x, y]: readonly [number, number]): void {
		oncommit({ ...currentStyle(), points: [x, y], ms: 0 });
	}

	function finish(): void {
		const done = stroke;
		stroke = undefined;
		schedule();
		if (!done) return;
		const ms = Math.round(performance.now() - done.started);
		oncommit({ ...strokeOf(done, ms), points: simplify(done.points) });
	}

	function down(event: PointerEvent): void {
		if (disabled || stroke || !event.isPrimary || event.button !== 0) return;
		event.preventDefault();
		const paper = event.currentTarget as HTMLElement;
		box = paper.getBoundingClientRect();
		keyed = false;
		const at = unitsAt(event.clientX, event.clientY, box);
		if (tool === 'fill') {
			schedule();
			fill(at);
			return;
		}
		try {
			paper.setPointerCapture(event.pointerId);
		} catch {
			// The pointer is already gone: its up still ends the stroke.
		}
		begin(event.pointerId, at);
	}

	function move(event: PointerEvent): void {
		if (stroke?.by !== event.pointerId) return;
		// Where the browser gathers the moves of one frame into one event, all of them, for a smooth line.
		const each = 'getCoalescedEvents' in event ? event.getCoalescedEvents() : [];
		for (const at of each.length > 0 ? each : [event]) add(...unitsAt(at.clientX, at.clientY, box));
		schedule();
	}

	function up(event: PointerEvent): void {
		if (stroke?.by === event.pointerId) finish();
	}

	/** Moves the pad's pen, drawing on the way while it's down. False where it's at the edge already. */
	function moveCursor(direction: Direction): boolean {
		const next = stepped(cursor, direction);
		keyed = true;
		schedule();
		if (next[0] === cursor[0] && next[1] === cursor[1]) return false;
		cursor = next;
		if (stroke?.by === KEYS) add(...cursor);
		return true;
	}

	function penDown(): void {
		keyed = true;
		if (stroke) return;
		if (tool === 'fill') {
			schedule();
			fill(cursor);
		} else {
			begin(KEYS, cursor);
		}
	}

	function keydown(event: KeyboardEvent): void {
		if (disabled) return;
		const direction = directionOfKey(event.key);
		if (direction) {
			event.preventDefault();
			moveCursor(direction);
		} else if (isPenKey(event.key)) {
			event.preventDefault();
			if (!event.repeat) penDown();
		}
	}

	function keyup(event: KeyboardEvent): void {
		if (isPenKey(event.key) && stroke?.by === KEYS) {
			event.preventDefault();
			finish();
		}
	}

	// A gamepad's A draws while held, and its d-pad moves the pen. At the edge with the pen up, the
	// d-pad goes on to move the focus, so that a gamepad can always leave the pad.
	const gamepad = (paper: HTMLElement): (() => void) => {
		const press = (event: Event): void => {
			const button = (event as CustomEvent<PadButton>).detail;
			if (disabled) return;
			if (button === 'a') {
				event.preventDefault();
				penDown();
			} else if (button === 'up' || button === 'down' || button === 'left' || button === 'right') {
				if (moveCursor(button) || stroke?.by === KEYS) event.preventDefault();
			}
		};
		const release = (event: Event): void => {
			if ((event as CustomEvent<PadButton>).detail === 'a' && stroke?.by === KEYS) finish();
		};
		paper.addEventListener(PAD_PRESS, press);
		paper.addEventListener(PAD_RELEASE, release);
		return () => {
			paper.removeEventListener(PAD_PRESS, press);
			paper.removeEventListener(PAD_RELEASE, release);
		};
	};
</script>

<div class="place" {@attach fit}>
	<!-- A drawing surface is an application to screen readers, which hand it the keys: Svelte doesn't
	count that role among the interactive ones. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class={['paper', { disabled }]}
		role="application"
		aria-label={label}
		aria-disabled={disabled}
		tabindex="0"
		style:width="{side}px"
		style:height="{side}px"
		style:background={PAPER}
		{@attach gamepad}
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={up}
		onkeydown={keydown}
		onkeyup={keyup}
		onfocus={() => {
			focused = true;
			schedule();
		}}
		onblur={() => {
			focused = false;
			if (stroke?.by === KEYS) finish();
			schedule();
		}}
		oncontextmenu={(event) => event.preventDefault()}
	>
		<canvas class="layer" aria-hidden="true" bind:this={baseCanvas}></canvas>
		<canvas class="layer" aria-hidden="true" bind:this={liveCanvas}></canvas>
	</div>
</div>

<style>
	.place {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
		min-height: 0;
	}

	.paper {
		position: relative;
		overflow: hidden;
		border-radius: var(--ui-radius-card);
		box-shadow: var(--ui-lift-1);
		cursor: crosshair;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		-webkit-touch-callout: none;
		-webkit-tap-highlight-color: transparent;
	}

	.paper.disabled {
		cursor: default;
	}

	.layer {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.paper:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .paper:focus:not(:focus-visible) {
		outline: none;
	}
</style>
