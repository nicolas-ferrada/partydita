<script lang="ts">
	// ¡Frena!: the road seen from the side, the space on it ending at a parking sign's post, and its
	// wheel stop where the car should come to rest. The star drives a small car toward it, its head
	// and what it wears over the door, speed lines trailing it until it brakes; braking, it leans
	// forward. Past the space, it crashes into the post; short of it, it stops there. With less
	// motion asked for, it leans without swaying into it.
	import type { Character } from '@partydita/protocol';
	import { estacionaLook, STAGE_VIEW } from '../looks';
	import type { Pose } from '../reaction';
	import type { EstacionaState } from '../sim';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
	}: {
		before: EstacionaState;
		current: EstacionaState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
	} = $props();

	const look = $derived(estacionaLook(before, current, alpha));
	// The car is drawn with its front at 312, and the sign's post a little past the space's far end,
	// for a front past it to hit.
	const car = $derived(look.front - 312);
	const post = $derived(look.far + 2.5);
	// A crash's points around where the front hits the post.
	const crash = $derived.by(() => {
		const x = post;
		const y = 210;
		const points = [
			[0, -22],
			[10, -8],
			[27, -12],
			[17, 2],
			[30, 15],
			[10, 10],
			[0, 22],
			[-10, 10],
			[-30, 15],
			[-17, 2],
			[-27, -12],
			[-10, -8],
		];
		return points.map(([dx = 0, dy = 0]) => `${x + dx},${y + dy}`).join(' ');
	});
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	<rect class="ground" x="0" y="244" width="360" height="56" />
	<path class="lane" d="M0 272H360" />
	<!-- The space, painted on the road, and its wheel stop where the car should rest. -->
	<rect class="zone" x={look.near} y="244" width={look.far - look.near} height="10" />
	<path class="edges" d="M{look.near} 244V254M{look.far} 244V254" />
	<rect
		class="ink stop"
		x={look.mark - 12}
		y="235"
		width="16"
		height="9"
		rx="2"
		stroke-width="2.5"
	/>
	<!-- The parking sign. -->
	<path class="pole" d="M{post} 244V172" />
	<rect class="ink sign" x={post - 16} y="146" width="32" height="32" rx="7" stroke-width="3" />
	<path class="letter" d="M{post - 5} 171V154H{post + 1}A5.5 5.5 0 0 1 {post + 1} 165H{post - 5}" />
	<g transform="translate({car} 0)">
		<path class={['speed', look.speeding && 'on']} d="M140 186H170M128 206H164M146 224H174" />
		{#if star !== null}
			<g transform="translate(203 134) scale(0.62)">
				<g class={['driver', look.braking && 'leaning']}>
					<Star character={star} {pose} />
				</g>
			</g>
		{/if}
		<path class="ink glass" d="M276 198L290 172H297L285 198Z" stroke-width="2.5" />
		<path
			class="ink body"
			d="M184 198H296Q312 200 312 214V222Q312 230 304 230H190Q182 230 182 222V206Q182 198 190 198Z"
			stroke-width="3"
		/>
		<circle class="ink lamp" cx="305" cy="208" r="4" stroke-width="2" />
		{#each [212, 280] as x (x)}
			<circle class="tyre" cx={x} cy="230" r="14" />
			<circle class="hub" cx={x} cy="230" r="5" />
		{/each}
	</g>
	{#if look.crashed}
		<polygon class="ink crash" points={crash} stroke-width="3" />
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

	.ground {
		fill: var(--ui-sunken);
	}

	.lane {
		stroke: var(--ui-prop-cream);
		stroke-opacity: 0.35;
		stroke-width: 4;
		stroke-dasharray: 22 18;
	}

	.zone {
		fill: var(--kit-mint);
		opacity: 0.45;
	}

	.edges {
		stroke: var(--ui-prop-cream);
		stroke-width: 3;
	}

	.stop {
		fill: var(--kit-yellow);
	}

	.pole {
		stroke: var(--ui-prop-cream);
		stroke-width: 5;
		stroke-linecap: round;
	}

	.sign {
		fill: var(--ui-accent-blue);
	}

	.letter {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.speed {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-opacity: 0.6;
		stroke-width: 4;
		stroke-linecap: round;
		opacity: 0;
	}

	.speed.on {
		opacity: 1;
	}

	.driver {
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}

	.leaning {
		transform: rotate(16deg);
	}

	.glass {
		fill: var(--kit-sky);
		fill-opacity: 0.75;
	}

	.body {
		fill: var(--kit-red);
	}

	.lamp {
		fill: var(--kit-yellow);
	}

	.tyre {
		fill: var(--ui-prop-ink);
	}

	.hub {
		fill: var(--ui-prop-cream);
	}

	.crash {
		fill: var(--kit-yellow);
	}

	/* The lines fade as it brakes; it sways forward into the brakes, and back up as it stops. */
	@media (prefers-reduced-motion: no-preference) {
		.speed {
			transition: opacity 0.4s;
		}

		.driver {
			transition: transform 0.3s ease-out;
		}

		.leaning {
			transition-duration: 0.18s;
		}
	}
</style>
