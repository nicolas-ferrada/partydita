<svelte:options namespace="svg" />

<script lang="ts">
	// A perfect's note: an eighth note over what landed perfectly, higher the longer the streak, as
	// its sound is. It floats up and fades once as it comes; with less motion asked for, it stays still
	// where it came.
	let { x, y, streak }: { x: number; y: number; streak: number } = $props();

	/** How much higher each perfect in a row draws it, up to the fifth. */
	const STEP = 6;
	const rise = $derived(STEP * (Math.min(streak, 5) - 1));
</script>

<g transform="translate({x} {y - rise})">
	<g class="note">
		<path class="stem" d="M4 -2V-24L13 -19" />
		<ellipse class="head" cx="0" cy="-2" rx="5" ry="4" transform="rotate(-20)" />
	</g>
</g>

<style>
	.stem {
		fill: none;
		stroke: var(--ui-prop-ink);
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.head {
		fill: var(--kit-yellow);
		stroke: var(--ui-prop-ink);
		stroke-width: 2;
	}

	@media (prefers-reduced-motion: no-preference) {
		.note {
			animation: sing 0.9s ease-out forwards;
		}
	}

	@keyframes sing {
		from {
			transform: translateY(6px);
			opacity: 0;
		}

		25% {
			opacity: 1;
		}

		to {
			transform: translateY(-22px);
			opacity: 0;
		}
	}
</style>
