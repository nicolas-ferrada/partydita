<script lang="ts">
	// ¡Esquiva!: a road of two lanes seen from the side, the near one and the far one, and the star
	// riding a bike in one of them, its lane lit, speed lines trailing it. Cones and boxes come at it
	// from ahead, each in one lane: those in the far lane pass behind the bike, and those in the near
	// one in front of it. A tap swerves it to the other lane. Hit, the bike tips onto its front wheel
	// against what it hit, which tips over. A dot for each obstacle, filled as it's past. With less
	// motion asked for, the road's dashes keep still.
	import type { Character } from '@partydita/protocol';
	import { BIKE_FRONT, carrilLook, LANE_Y, laneY, STAGE_VIEW, type Obstacle } from '../looks';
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
	const far = $derived(look.obstacles.filter((o) => o.lane === 1));
	const near = $derived(look.obstacles.filter((o) => o.lane !== 1));
	// The bike is drawn on the near lane's ground line, and moved up to wherever it rides.
	const lift = $derived(look.y - LANE_Y[0]);
	// The lit lane: the strip of road the bike rides in.
	const strip = $derived(look.lane === 1 ? { y: 200, height: 51 } : { y: 251, height: 49 });
	// A crash's points around where the front wheel hits.
	const crash = $derived.by(() => {
		const x = BIKE_FRONT + 2;
		const y = look.y - 16;
		const points = [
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
		];
		return points.map(([dx = 0, dy = 0]) => `${x + dx},${y + dy}`).join(' ');
	});
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	{#snippet obstacle({ k, x, lane, hit }: Obstacle)}
		<!-- Drawn from its bottom left on its lane's ground line; the far lane's a little smaller. Hit,
		     it tips over away from the bike. -->
		<g transform="translate({x} {laneY(lane)}) scale({lane === 1 ? 0.9 : 1})">
			<g transform={hit ? 'rotate(32 22 0)' : undefined}>
				{#if k % 2 === 0}
					<path class="ink cone" d="M4 -4L11 -30L18 -4Z" stroke-width="2.5" />
					<path class="stripe" d="M7.6 -17H14.4" />
					<rect class="ink cone" x="0" y="-5" width="22" height="5" rx="1.5" stroke-width="2.5" />
				{:else}
					<rect class="ink crate" x="0" y="-22" width="22" height="22" rx="2" stroke-width="2.5" />
					<path class="planks" d="M2 -2L20 -20M2 -20L20 -2" />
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
	{#if look.crashed}
		<polygon class="ink crash" points={crash} stroke-width="2.5" />
	{/if}
	{#each { length: look.count }, k (k)}
		<circle
			class={['pip', 'ink', k < look.cleared && 'done']}
			cx={180 - (look.count - 1) * 14.4 + k * 28.8}
			cy="-4"
			r="9.4"
			stroke-width="4"
		/>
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

	.pip {
		fill: var(--ui-prop-cream);
	}

	.done {
		fill: var(--kit-mint);
	}

	@media (prefers-reduced-motion: reduce) {
		.dashes {
			stroke-dashoffset: 0 !important;
		}
	}
</style>
