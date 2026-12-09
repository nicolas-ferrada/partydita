<script lang="ts">
	// ¡Frena!: the road seen from above, the car ahead parked at its top, and the space before it
	// between two lines. The player's car drives up with their face at the wheel; braking, it leaves
	// skid marks behind it. Past the far line it crashes into the car ahead.
	import type { GameSeat } from '@partydita/game-kit';
	import { CAR_LENGTH, estacionaLook } from '../looks';
	import type { EstacionaState } from '../sim';
	import Head from './Head.svelte';

	let {
		before,
		current,
		alpha,
		side,
		seat,
	}: {
		before: EstacionaState;
		current: EstacionaState;
		alpha: number;
		side: number;
		seat: GameSeat | undefined;
	} = $props();

	const look = $derived(estacionaLook(before, current, alpha));
	// Where the front was as it started braking, where the skid marks start.
	let brakedAt = $state<number | null>(null);
	$effect.pre(() => {
		if (look.braking && brakedAt === null) brakedAt = look.front;
	});
	const skid = $derived(
		brakedAt === null ? null : { from: brakedAt + CAR_LENGTH - 3, to: look.front + CAR_LENGTH - 3 },
	);

	const LEFT = 38;
	const WIDTH = 24;
</script>

<svg class="scene" viewBox="0 0 100 100" aria-hidden="true">
	<rect class="road" x="26" y="-2" width="48" height="104" />
	<path class="edge" d="M26,-2 V102 M74,-2 V102" />
	<!-- The space: its zone, and its two lines. -->
	<rect class="zone" x="27" y={look.far} width="46" height={look.near - look.far} />
	<path class="line" d="M27,{look.far} H73 M27,{look.near} H73" />
	<!-- The car ahead, parked. -->
	<rect
		class="parked ink"
		x={LEFT}
		y={look.ahead - CAR_LENGTH - 1}
		width={WIDTH}
		height={CAR_LENGTH}
		rx="5"
	/>
	{#if skid !== null}
		<path
			class="skid"
			d="M{LEFT + 5},{skid.from} V{skid.to} M{LEFT + WIDTH - 5},{skid.from} V{skid.to}"
		/>
	{/if}
	<!-- The player's car, its front up. -->
	<rect class="car ink" x={LEFT} y={look.front} width={WIDTH} height={CAR_LENGTH} rx="5" />
	<rect class="glass ink" x={LEFT + 4} y={look.front + 2.5} width={WIDTH - 8} height="4" rx="1.5" />
	{#if look.braking}
		<rect class="light" x={LEFT + 2} y={look.front + CAR_LENGTH - 2} width="5" height="2" rx="1" />
		<rect
			class="light"
			x={LEFT + WIDTH - 7}
			y={look.front + CAR_LENGTH - 2}
			width="5"
			height="2"
			rx="1"
		/>
	{/if}
	{#if look.crashed}
		<polygon
			class="crash ink"
			points="50,{look.ahead - 9} 54,{look.ahead - 3} 61,{look.ahead - 5} 57,{look.ahead +
				1} 62,{look.ahead + 6} 54,{look.ahead + 4} 50,{look.ahead + 9} 46,{look.ahead +
				4} 38,{look.ahead + 6} 43,{look.ahead + 1} 39,{look.ahead - 5} 46,{look.ahead - 3}"
		/>
	{/if}
</svg>
<Head {seat} {side} x={50} y={look.front + CAR_LENGTH * 0.6} d={13} tilt={look.crashed ? 18 : 0} />

<style>
	.scene {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}

	.ink {
		stroke: var(--ui-prop-ink);
		stroke-width: 1.2;
		stroke-linejoin: round;
	}

	.road {
		fill: rgb(var(--kit-ink-rgb) / 55%);
	}

	.edge {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 1;
		stroke-dasharray: 4 4;
	}

	.zone {
		fill: var(--kit-mint);
		opacity: 0.4;
	}

	.line {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 1.4;
	}

	.parked {
		fill: var(--kit-sky);
	}

	.car {
		fill: var(--kit-coral);
	}

	.glass {
		fill: var(--ui-prop-cream);
		stroke-width: 0.8;
	}

	.light {
		fill: var(--kit-red);
	}

	.skid {
		fill: none;
		stroke: var(--ui-prop-ink);
		stroke-width: 2;
		opacity: 0.6;
	}

	.crash {
		fill: var(--kit-yellow);
	}
</style>
