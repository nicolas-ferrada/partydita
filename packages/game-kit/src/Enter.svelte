<script lang="ts">
	// What it holds comes in as it shows: it fades in as it slides from a little below, by a share of
	// its own height, as the production client's phases, ballots and podium steps do, or from the
	// side, by a share of its width, as its answers do. It's there and tappable from the first frame,
	// and with less motion it shows in place at once. Shown again, as keyed by a phase, it comes in
	// again.
	import type { Snippet } from 'svelte';

	let {
		offset = 0.04,
		sideways = false,
		duration = 280,
		delay = 0,
		fill = false,
		children,
	}: {
		/**
		 * Where it comes from, as a share of its height: below it when positive, above it when not;
		 * or sideways, of its width: from its right when positive, its left when not.
		 */
		offset?: number;
		/** It comes in from the side rather than from below. */
		sideways?: boolean;
		/** In milliseconds. */
		duration?: number;
		/** In milliseconds, as a list's rows come one after another. */
		delay?: number;
		/**
		 * It takes its parent's height, as a phase that fills the frame: a column whose items can take
		 * the height in their turn.
		 */
		fill?: boolean;
		children: Snippet;
	} = $props();

	const from = $derived(`${offset * 100}%`);
</script>

<div
	class={{ enter: true, fill }}
	style:--from-x={sideways ? from : '0%'}
	style:--from-y={sideways ? '0%' : from}
	style:--duration="{duration}ms"
	style:--delay="{delay}ms"
>
	{@render children()}
</div>

<style>
	.enter {
		animation: enter var(--duration) cubic-bezier(0.215, 0.61, 0.355, 1) var(--delay) backwards;
	}

	.fill {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}

	@keyframes enter {
		from {
			opacity: 0;
			transform: translate(var(--from-x), var(--from-y));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.enter {
			animation: none;
		}
	}
</style>
