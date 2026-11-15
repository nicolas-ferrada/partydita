<script lang="ts">
	// Confetti over what's under it, once, as it first shows: one canvas over its positioned parent,
	// drawn only while the burst lasts, that takes no tap, with the podium's pieces or as many as the
	// game throws. None with less motion.
	import { zoomOf } from '@partydita/ui/zoom';
	import { untrack } from 'svelte';
	import { CONFETTI_MS, confettiPieces, pieceAt } from './confetti';
	import { lessMotion } from './motion';

	let {
		count,
	}: {
		/** How many pieces it throws: the podium's by default. */
		count?: number;
	} = $props();

	let shown = $state(!lessMotion());

	const burst = (canvas: HTMLCanvasElement): (() => void) => {
		const context = canvas.getContext('2d');
		if (!context) {
			shown = false;
			return () => {};
		}
		// Read once, as the burst starts: a burst is thrown once, as it first shows. At the screen's
		// pixels it covers, where the page's zoom grows its own.
		const pieces = confettiPieces(untrack(() => count));
		const ratio = (window.devicePixelRatio || 1) * zoomOf(canvas);
		let frame = requestAnimationFrame(function draw(start) {
			const paint = (now: number): void => {
				const t = (now - start) / CONFETTI_MS;
				if (t >= 1) {
					shown = false;
					return;
				}
				const { clientWidth: width, clientHeight: height } = canvas;
				if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
				if (canvas.height !== Math.round(height * ratio))
					canvas.height = Math.round(height * ratio);
				context.setTransform(ratio, 0, 0, ratio, 0, 0);
				context.clearRect(0, 0, width, height);
				for (const piece of pieces) {
					const at = pieceAt(piece, t, width, height);
					context.save();
					context.globalAlpha = at.alpha;
					context.fillStyle = piece.color;
					context.translate(at.x, at.y);
					context.rotate(at.angle);
					context.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
					context.restore();
				}
				frame = requestAnimationFrame(paint);
			};
			paint(start);
		});
		return () => cancelAnimationFrame(frame);
	};
</script>

{#if shown}
	<canvas class="confetti" aria-hidden="true" {@attach burst}></canvas>
{/if}

<style>
	.confetti {
		position: absolute;
		z-index: 3;
		inset: 0;
		width: 100%;
		height: 100%;
		pointer-events: none;
	}
</style>
