<script lang="ts">
	// ¡Cruza!: the star stands at the edge of a cliff, a gap before the next one, in a world that goes
	// on to the right, the stage following it. A stick grows up from the edge by itself, the star
	// straining; a tap makes it fall across the gap, faster and faster. On the next cliff, the star
	// walks across it to that cliff's far edge, and the next gap comes. Short of the next cliff or past
	// it, the star walks to the stick's tip and falls into the gap, and is back at the same edge a
	// moment later. With less motion asked for, the star doesn't bob as it walks, and one that fell is
	// simply down in the gap.
	import type { Character } from '@partydita/protocol';
	import { CLIFF_TOP, HERO_AT, puenteLook, STAGE_VIEW } from '../looks';
	import type { Pose } from '../reaction';
	import type { PuenteState } from '../sim';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
	}: {
		before: PuenteState;
		current: PuenteState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
	} = $props();

	const look = $derived(puenteLook(before, current, alpha));
	// The star's drawing is half the stage's units, and stands this far back from the edge, so that
	// it stands on its cliff, its toes at the edge.
	const SIZE = 0.5;
	const BACK = 16;
	// How far down the gap one who fell ends, its feet past the square's foot.
	const DROP = 300 - CLIFF_TOP + 10;
	const STICK = 5;
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	{#snippet hero(character: Character)}
		<g transform="translate({-60 * SIZE} {-136 * SIZE}) scale({SIZE})">
			<Star {character} {pose} />
		</g>
	{/snippet}
	{#if star !== null && look.fell !== null}
		<!-- Behind the cliffs: it walks to the stick's tip and falls down the gap. -->
		<g transform="translate({HERO_AT + look.fell.walk} {CLIFF_TOP + DROP})">
			<g class="fall" style:--walk="{BACK + look.fell.walk}px" style:--drop="{DROP}px">
				{@render hero(star)}
			</g>
		</g>
	{/if}
	{#each look.platforms as { k, x, width } (k)}
		<rect class="ink cliff" {x} y={CLIFF_TOP} {width} height={310 - CLIFF_TOP} stroke-width="3" />
		<rect class="ink grass" {x} y={CLIFF_TOP} {width} height="9" stroke-width="3" />
	{/each}
	{#if look.stick !== null}
		<g transform="translate({look.stick.x} {CLIFF_TOP - STICK / 2}) rotate({look.stick.angle})">
			<rect
				class="ink stick"
				x={-STICK / 2}
				y={-look.stick.length}
				width={STICK}
				height={look.stick.length}
				rx="1.5"
				stroke-width="1.5"
			/>
		</g>
	{/if}
	{#if star !== null && look.fell === null}
		<g transform="translate({HERO_AT - BACK} {CLIFF_TOP})">
			<g class={[look.walking && 'walking']}>{@render hero(star)}</g>
		</g>
	{/if}
</svg>

<style>
	.scene {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	.ink {
		stroke: var(--ui-prop-ink);
		stroke-linejoin: round;
	}

	.cliff {
		fill: var(--ui-sunken);
	}

	.grass {
		fill: var(--kit-mint);
	}

	.stick {
		fill: var(--ui-prop-wood);
	}

	@media (prefers-reduced-motion: no-preference) {
		/* A step every quarter of a second as it walks across. */
		.walking {
			animation: step 0.25s ease-in-out infinite;
		}

		/* Within the moment the world holds still after it. */
		.fall {
			animation: fall 0.5s;
		}
	}

	@keyframes step {
		50% {
			transform: translateY(-4px);
		}
	}

	/* From the edge, along the stick to its tip, then down the gap, faster and faster. */
	@keyframes fall {
		from {
			transform: translate(calc(-1 * var(--walk)), calc(-1 * var(--drop)));
			animation-timing-function: linear;
		}

		55% {
			transform: translate(0, calc(-1 * var(--drop)));
			animation-timing-function: ease-in;
		}
	}
</style>
