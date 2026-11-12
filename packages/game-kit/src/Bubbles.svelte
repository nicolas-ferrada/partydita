<script lang="ts">
	// The bubbles behind a game, the theme's bokeh: each rises from below its area to above it,
	// swaying, in one of the bokeh's colors at its strength (--ui-bokeh-strength). Only their
	// transforms move, which the graphics card does, so the page draws nothing for them; with less
	// motion they stay where they are. They take no tap.
	import { bubbles } from './bubbles';

	const BUBBLES = bubbles();
	// The sway's turn, in seconds: a sine of the time × 0.6, as the production client sways them.
	const SWAY_S = (2 * Math.PI) / 0.6;

	let height = $state(0);
</script>

<div class="bubbles" aria-hidden="true" bind:clientHeight={height} style:--h="{height}px">
	{#each BUBBLES as bubble, i (i)}
		<div
			class="rise"
			style:--at={1.1 - bubble.offset * 1.3}
			style:--rise="{1 / bubble.speed}s"
			style:--rise-delay="{-bubble.offset / bubble.speed}s"
			style:left="{bubble.x * 100}%"
		>
			<div
				class="sway"
				style:--sway="{SWAY_S / 2}s"
				style:--sway-delay="{-((bubble.offset * 6) / (2 * Math.PI)) * SWAY_S}s"
			>
				<div
					class="bubble"
					style:width="{bubble.radius * 2}px"
					style:height="{bubble.radius * 2}px"
					style:margin="{-bubble.radius}px 0 0 {-bubble.radius}px"
					style:background={bubble.color}
				></div>
			</div>
		</div>
	{/each}
</div>

<style>
	.bubbles {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}

	/* From 1.1 of the area's height down to -0.2 of it: in from below, out above. */
	.rise {
		position: absolute;
		top: 0;
		transform: translateY(calc(var(--h) * var(--at)));
		animation: rise var(--rise) linear var(--rise-delay) infinite;
	}

	@keyframes rise {
		from {
			transform: translateY(calc(var(--h) * 1.1));
		}
		to {
			transform: translateY(calc(var(--h) * -0.2));
		}
	}

	.sway {
		animation: sway var(--sway) ease-in-out var(--sway-delay) infinite alternate;
	}

	@keyframes sway {
		from {
			transform: translateX(-18px);
		}
		to {
			transform: translateX(18px);
		}
	}

	.bubble {
		border-radius: 50%;
		opacity: var(--ui-bokeh-strength);
	}

	@media (prefers-reduced-motion: reduce) {
		.rise,
		.sway {
			animation: none;
		}
	}
</style>
