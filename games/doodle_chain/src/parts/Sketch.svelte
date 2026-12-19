<script lang="ts">
	// A drawing as the game shows it, a picture rather than a pad: the draw kit's painting on a square
	// as wide as its place, at the screen's pixels up to twice the page's. With a replay, it draws
	// again stroke by stroke from when the replay started on the server's clock, over its time, so
	// that every screen draws the same stroke at the same moment; with less motion, or once it's
	// over, the whole drawing. Before the drawing comes, blank paper with what's said of it. The
	// bucket's fills are worked out once each, and kept for every frame and every resize after.
	import { lessMotion, zoomOf, type ServerClock } from '@partydita/game-kit';
	import { type Drawing, PAPER, SIDE } from '@partydita/game-kit/draw/drawing';
	import { createFills } from '@partydita/game-kit/draw/fills';
	import { paintDrawing, paintPaper } from '@partydita/game-kit/draw/paint';
	import { planReplay, replayAt } from '@partydita/game-kit/draw/replay';

	let {
		drawing,
		label,
		clock,
		replay = null,
		note = '',
	}: {
		/** The drawing, or undefined while it hasn't come. */
		drawing: Drawing | undefined;
		/** What the picture is, for a screen reader. */
		label: string;
		clock: ServerClock;
		/** When its replay started, on the server's clock, and how long it takes; null for none. */
		replay?: { readonly since: number; readonly ms: number } | null;
		/** Words over blank paper, as while the drawing comes. */
		note?: string;
	} = $props();

	// The most screen pixels it paints for each of the page's.
	const MOST_RATIO = 2;

	let side = $state(0);
	let canvas = $state<HTMLCanvasElement>();
	const fills = createFills();
	$effect(() => () => fills.clear());

	const fit = (place: HTMLElement): (() => void) => {
		const observer = new ResizeObserver(([entry]) => {
			if (entry) side = Math.floor(entry.contentRect.width);
		});
		observer.observe(place);
		return () => observer.disconnect();
	};

	$effect(() => {
		if (!canvas || side <= 0) return;
		const pen = canvas.getContext('2d');
		if (!pen) return;
		const ratio = Math.min(MOST_RATIO, (window.devicePixelRatio || 1) * zoomOf(canvas));
		canvas.width = Math.round(side * ratio);
		canvas.height = canvas.width;
		pen.setTransform(canvas.width / SIDE, 0, 0, canvas.width / SIDE, 0, 0);
		const shown = drawing;
		if (shown === undefined) return paintPaper(pen);
		if (replay === null || lessMotion()) return paintDrawing(pen, shown, fills);
		const plan = planReplay(shown, replay.ms);
		const { since } = replay;
		let frame = 0;
		const paint = (): void => {
			const now = clock.now();
			const ms = now === null ? 0 : now - since;
			paintDrawing(pen, ms >= plan.length ? shown : replayAt(plan, Math.max(0, ms)), fills);
			if (ms < plan.length) frame = requestAnimationFrame(paint);
		};
		paint();
		return () => cancelAnimationFrame(frame);
	});
</script>

<div class="sketch" role="img" aria-label={label} style:background={PAPER} {@attach fit}>
	<canvas bind:this={canvas} aria-hidden="true"></canvas>
	{#if note !== ''}
		<p class="note" aria-hidden="true">{note}</p>
	{/if}
</div>

<style>
	.sketch {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		overflow: hidden;
		border-radius: var(--ui-radius-card);
		box-shadow: var(--ui-lift-1);
	}

	canvas {
		display: block;
		width: 100%;
		height: 100%;
	}

	/* Words on the paper's middle, in the paper's own ink. */
	.note {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		margin: 0;
		padding: var(--ui-space-4);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		text-align: center;
	}
</style>
