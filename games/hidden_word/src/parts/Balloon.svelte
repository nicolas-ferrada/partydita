<script lang="ts">
	// The balloon, as the production client paints it: an oval with its shine, its knot and its
	// string, inflating and turning from sky blue to coral with each mistake, overshooting a little as
	// it grows, and shaking as one lands; popped, ten rays where it was, in coral, and its string limp.
	// It shows as it is, with no movement, as it first shows and with less motion. Screen readers
	// skip it: the words beside it say how many mistakes it holds.
	import { lessMotion, Shake } from '@partydita/game-kit';
	import { untrack } from 'svelte';
	import { backOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import {
		BALLOON_BOX,
		BALLOON_MIDDLE,
		balloonColor,
		balloonShape,
		BURST,
		inflationOf,
		LIMP_STRING_TOP,
		stringPath,
	} from '../balloon';

	let {
		misses,
		max,
		popped = false,
		scale = 1,
	}: {
		/** The word's mistakes so far. */
		misses: number;
		/** The mistakes that pop it. */
		max: number;
		popped?: boolean;
		/** Smaller, as on a short screen. */
		scale?: number;
	} = $props();

	const inflated = Tween.of(() => inflationOf(misses, max), {
		duration: lessMotion() ? 0 : 450,
		easing: backOut,
	});
	const shape = $derived(balloonShape(inflated.current));
	const { x, y } = BALLOON_MIDDLE;

	// A shake for each new mistake, never for those it shows with. A word's mistakes only grow while
	// it shows: the next word draws it again.
	const first = untrack(() => misses);
	const landed = $derived(misses === first ? null : misses);
</script>

<Shake trigger={landed}>
	<svg
		class="balloon"
		viewBox="0 0 {BALLOON_BOX.width} {BALLOON_BOX.height}"
		width={BALLOON_BOX.width * scale}
		height={BALLOON_BOX.height * scale}
		aria-hidden="true"
		focusable="false"
		style:--color={balloonColor(inflated.current)}
	>
		{#if popped}
			{#each BURST as ray, at (at)}
				<line class="ray" x1={ray.x1} y1={ray.y1} x2={ray.x2} y2={ray.y2} />
			{/each}
			<path class="string" d={stringPath(LIMP_STRING_TOP)} />
		{:else}
			<path class="string" d={stringPath(shape.knot + 6)} />
			<ellipse class="body" cx={x} cy={y} rx={shape.rx} ry={shape.ry} />
			<ellipse
				class="shine"
				cx={x - 0.35 * shape.rx}
				cy={y - 0.45 * shape.rx}
				rx={0.225 * shape.rx}
				ry={0.35 * shape.rx}
			/>
			<path
				class="body"
				d="M{x} {shape.knot - 2} L{x - 5} {shape.knot + 6} L{x + 5} {shape.knot + 6} Z"
			/>
		{/if}
	</svg>
</Shake>

<style>
	.balloon {
		display: block;
	}

	.body {
		fill: var(--color);
	}

	.shine {
		fill: rgb(var(--ui-text-rgb) / 35%);
	}

	.string {
		fill: none;
		stroke: var(--ui-border);
		stroke-width: 1.5;
	}

	.ray {
		stroke: var(--color);
		stroke-width: 4;
		stroke-linecap: round;
	}
</style>
