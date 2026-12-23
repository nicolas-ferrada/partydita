<script lang="ts">
	// The goal's mark over a microgame, from its tally: a dot for each moment its goal asks for, the
	// balloons, the jumps, the obstacles or the boxes, each filled as it's cleared, and a flag at its
	// end, raised once the goal is met, which keeps the heart, or once a miss before it cost it, a
	// broken heart in its place, or a cross where there are no hearts; past the goal, either way, the
	// points so far, popping in as each is made. Drawn for the eye alone, since the whole stage is one
	// button, its words as generated content; with less motion asked for, nothing pops.
	import { HEART_BROKEN } from '../icons';
	import type { Run } from '../run';

	let {
		run,
		side,
		points,
		hearts,
	}: {
		run: Run;
		/** The square's side, in CSS pixels. */
		side: number;
		/** The points past the goal so far, in words, or null before the first. */
		points: string | null;
		/** The match is played with hearts, which a miss costs: not a round of the Zapping. */
		hearts: boolean;
	} = $props();

	/** A dot's size, as a share of the square's side: the scene's own dots were this size. */
	const DOT = 0.052;
	const dot = $derived(Math.max(8, Math.round(side * DOT)));
</script>

<div class={['tally', run.met && 'met']} style:--dot="{dot}px" aria-hidden="true">
	{#each { length: run.goal }, k (k)}
		<span class={['dot', k < run.cleared && 'done']}></span>
	{/each}
	{#if run.missed}
		<svg class={['lost', hearts ? 'heart' : 'cross']} viewBox="0 0 24 24">
			<path d={hearts ? HEART_BROKEN : 'M6 6L18 18M18 6L6 18'} />
		</svg>
	{:else}
		<svg class="flag" viewBox="0 0 24 24">
			<path class="pole" d="M6 2.5V22" />
			<path class="cloth" d="M6 3.5H19L15.5 8.25L19 13H6Z" />
		</svg>
	{/if}
	{#if points !== null}
		{#key points}
			<span class="points" data-words={points}></span>
		{/key}
	{/if}
</div>

<style>
	/* Along the sky over the scene, where its middle is 56 of the square's 360 units down. */
	.tally {
		position: absolute;
		top: calc(15.5% - var(--dot) * 0.7);
		right: 0;
		left: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: calc(var(--dot) * 0.55);
		height: calc(var(--dot) * 1.4);
		pointer-events: none;
	}

	.dot {
		box-sizing: border-box;
		width: var(--dot);
		height: var(--dot);
		border: calc(var(--dot) * 0.2) solid var(--ui-prop-ink);
		border-radius: 50%;
		background: var(--ui-prop-cream);
	}

	.done {
		background: var(--kit-mint);
	}

	.flag,
	.lost {
		width: calc(var(--dot) * 1.4);
		height: calc(var(--dot) * 1.4);
		overflow: visible;
	}

	.pole {
		fill: none;
		stroke: var(--ui-prop-ink);
		stroke-width: 2.6;
		stroke-linecap: round;
	}

	.cloth {
		fill: var(--ui-prop-cream);
		stroke: var(--ui-prop-ink);
		stroke-width: 2.2;
		stroke-linejoin: round;
	}

	.met .cloth {
		fill: var(--kit-mint);
	}

	.lost path {
		stroke: var(--ui-prop-ink);
		stroke-width: 2;
		stroke-linejoin: round;
		paint-order: stroke;
	}

	.lost.heart path {
		fill: var(--kit-red);
	}

	.lost.cross path {
		fill: none;
		stroke: var(--kit-red);
		stroke-width: 4.5;
		stroke-linecap: round;
	}

	.points {
		padding: 0 0.35em;
		border: 2px solid var(--ui-prop-ink);
		border-radius: 999px;
		background: var(--kit-yellow);
		color: var(--ui-prop-ink);
		font: var(--ui-text-title);
		font-size: calc(var(--dot) * 1.25);
		font-variant-numeric: tabular-nums;
		line-height: 1.15;
	}

	.points::before {
		content: attr(data-words);
	}

	@media (prefers-reduced-motion: no-preference) {
		.points {
			animation: pop 0.25s ease-out;
		}

		.met .flag,
		.lost {
			animation: pop 0.25s ease-out;
		}
	}

	@keyframes pop {
		from {
			transform: scale(1.5);
		}

		to {
			transform: none;
		}
	}
</style>
