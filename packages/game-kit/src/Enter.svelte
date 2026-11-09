<script lang="ts">
	// What it holds comes in as it shows: it fades in as it slides from a little below, by a share of
	// its own height, as the production client's phases, ballots and podium steps do. It's there and
	// tappable from the first frame, and with less motion it shows in place at once. Shown again,
	// as keyed by a phase, it comes in again.
	import type { Snippet } from 'svelte';

	let {
		offset = 0.04,
		duration = 280,
		delay = 0,
		children,
	}: {
		/** Where it comes from, as a share of its height: below it when positive, above it when not. */
		offset?: number;
		/** In milliseconds. */
		duration?: number;
		/** In milliseconds, as a list's rows come one after another. */
		delay?: number;
		children: Snippet;
	} = $props();
</script>

<div
	class="enter"
	style:--from="{offset * 100}%"
	style:--duration="{duration}ms"
	style:--delay="{delay}ms"
>
	{@render children()}
</div>

<style>
	.enter {
		animation: enter var(--duration) cubic-bezier(0.215, 0.61, 0.355, 1) var(--delay) backwards;
	}

	@keyframes enter {
		from {
			opacity: 0;
			transform: translateY(var(--from));
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.enter {
			animation: none;
		}
	}
</style>
