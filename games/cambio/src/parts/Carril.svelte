<script lang="ts">
	// ¡Esquiva!: a road of two lanes seen from the side, the near one and the far one, and the star
	// riding a bike in one of them, its lane lit, speed lines trailing it. Cones and boxes come at it
	// from ahead, each in one lane: those in the far lane pass behind the bike, and those in the near
	// one in front of it. A tap swerves it to the other lane. Hit, the bike tips onto its front wheel in
	// a burst, what it hit flies off the road, and the bike rides on a moment later. With less motion
	// asked for, the road's dashes keep still, and what it hit tips over, then is gone.
	import type { Character } from '@partydita/protocol';
	import { carrilLook, LANE_Y, laneY, STAGE_VIEW, type Obstacle } from '../looks';
	import type { Pose } from '../reaction';
	import type { CarrilState } from '../sim';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
	}: {
		before: CarrilState;
		current: CarrilState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
	} = $props();

	const look = $derived(carrilLook(before, current, alpha));
	// Those hit so far, off the road for good: each frame keeps them, since the simulation doesn't.
	let knocked: readonly number[] = [];
	const obstacles = $derived.by((): readonly Obstacle[] => {
		const hit = look.obstacles.find((o) => o.hit);
		if (hit !== undefined && !knocked.includes(hit.k)) knocked = [...knocked, hit.k];
		return look.obstacles.filter((o) => o.hit || !knocked.includes(o.k));
	});
	const far = $derived(obstacles.filter((o) => o.lane === 1));
	const near = $derived(obstacles.filter((o) => o.lane !== 1));
	// The bike is drawn on the near lane's ground line, and moved up to wherever it rides.
	const lift = $derived(look.y - LANE_Y[0]);
	// The lit lane: the strip of road the bike rides in.
	const strip = $derived(look.lane === 1 ? { y: 200, height: 51 } : { y: 251, height: 49 });
	// A crash's points around the middle of where the bike hits, the left side of what it hit.
	const CRASH = [
		[0, -16],
		[7, -6],
		[19, -9],
		[12, 1],
		[21, 11],
		[7, 7],
		[0, 16],
		[-7, 7],
		[-19, 9],
		[-12, 1],
		[-19, -9],
		[-7, -6],
	]
		.map(([dx = 0, dy = 0]) => `${dx},${dy - 20}`)
		.join(' ');
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	{#snippet obstacle({ k, x, lane, hit }: Obstacle)}
		<!-- Drawn from its bottom left on its lane's ground line; the far lane's a little smaller. Hit,
		     it's knocked away from the bike and off the road, a crash's burst where it was. -->
		<g transform="translate({x} {laneY(lane)}) scale({lane === 1 ? 0.9 : 1})">
			{#if hit}
				<polygon class="ink crash" points={CRASH} stroke-width="2.5" />
			{/if}
			<g class={[hit && 'knocked']}>
				{#if k % 2 === 0}
					<path class="ink cone" d="M5 -5L14 -38L23 -5Z" stroke-width="2.5" />
					<path class="stripe" d="M9.6 -21H18.4" />
					<rect class="ink cone" x="0" y="-6" width="28" height="6" rx="2" stroke-width="2.5" />
				{:else}
					<rect
						class="ink crate"
						x="0"
						y="-28"
						width="28"
						height="28"
						rx="2.5"
						stroke-width="2.5"
					/>
					<path class="planks" d="M3 -3L25 -25M3 -25L25 -3" />
				{/if}
			</g>
		</g>
	{/snippet}
	<rect class="road" x="0" y="196" width="360" height="104" />
	<rect class="lit" x="0" y={strip.y} width="360" height={strip.height} />
	<path class="curb" d="M0 198H360" />
	<path class="dashes" d="M-40 251H400" style:stroke-dashoffset={look.road % 40} />
	{#each far as o (o.k)}
		{@render obstacle(o)}
	{/each}
	<g transform="translate(0 {lift})">
		<g transform={look.crashed ? 'rotate(16 107 274)' : undefined}>
			<path class={['speed', look.riding && 'on']} d="M24 238H50M14 252H44M28 266H52" />
			{#if star !== null}
				<g transform="translate(55 178) scale(0.55)">
					<Star character={star} {pose} />
				</g>
			{/if}
			{#each [77, 107] as x (x)}
				<circle class="ink tyre" cx={x} cy="263" r="11" stroke-width="3" />
				<circle class="hub" cx={x} cy="263" r="2.5" />
			{/each}
			<path class="frame" d="M77 263L90 262L102 240M90 262L86 241M77 263L86 241L102 240L107 263" />
			<path class="bar" d="M98 236H108" />
			<rect class="ink seat" x="80" y="238" width="13" height="5" rx="2" stroke-width="2" />
		</g>
	</g>
	{#each near as o (o.k)}
		{@render obstacle(o)}
	{/each}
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

	.road {
		fill: var(--ui-sunken);
	}

	.lit {
		fill: var(--ui-prop-cream);
		opacity: 0.1;
	}

	.curb {
		stroke: var(--ui-prop-cream);
		stroke-opacity: 0.35;
		stroke-width: 4;
	}

	.dashes {
		stroke: var(--ui-prop-cream);
		stroke-opacity: 0.35;
		stroke-width: 4;
		stroke-dasharray: 22 18;
	}

	.cone {
		fill: var(--kit-orange);
	}

	.stripe {
		stroke: var(--ui-prop-cream);
		stroke-width: 4;
	}

	.crate {
		fill: var(--ui-prop-wood);
	}

	.planks {
		stroke: var(--ui-prop-ink);
		stroke-opacity: 0.45;
		stroke-width: 2;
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

	.tyre {
		fill: none;
	}

	.hub {
		fill: var(--ui-prop-ink);
	}

	.frame {
		fill: none;
		stroke: var(--kit-sky);
		stroke-width: 4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.bar {
		stroke: var(--ui-prop-ink);
		stroke-width: 4;
		stroke-linecap: round;
	}

	.seat {
		fill: var(--ui-prop-ink);
	}

	.crash {
		fill: var(--kit-yellow);
	}

	/* Tipped over, from its bottom right. */
	.knocked {
		transform: rotate(32deg);
		transform-box: fill-box;
		transform-origin: 100% 100%;
	}

	@media (prefers-reduced-motion: no-preference) {
		/* Up and away off the road, turning over, gone as the bike rides on. */
		.knocked {
			animation: knocked 0.55s ease-out forwards;
		}
	}

	@keyframes knocked {
		from {
			transform: none;
			opacity: 1;
		}

		70% {
			opacity: 1;
		}

		to {
			transform: translate(130px, -120px) rotate(300deg);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.dashes {
			stroke-dashoffset: 0 !important;
		}
	}
</style>
