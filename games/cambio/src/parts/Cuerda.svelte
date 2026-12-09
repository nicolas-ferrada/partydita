<script lang="ts">
	// ¡Salta!: two kids turn a rope, and the jumper between them, with the player's face, jumps as it
	// comes under their feet. The rope swings behind them over the top of its turn and in front of
	// them under it; tangled, it wraps around their legs. A dot for each pass, filled as it's
	// cleared.
	import type { GameSeat } from '@partydita/game-kit';
	import { cuerdaLook, GROUND_Y, HANDS_Y } from '../looks';
	import type { CuerdaState } from '../sim';
	import Head from './Head.svelte';

	let {
		before,
		current,
		alpha,
		side,
		seat,
	}: {
		before: CuerdaState;
		current: CuerdaState;
		alpha: number;
		side: number;
		seat: GameSeat | undefined;
	} = $props();

	const look = $derived(cuerdaLook(before, current, alpha));
	const rope = $derived(`M14,${HANDS_Y} Q50,${look.controlY} 86,${HANDS_Y}`);
	// The jumper's feet, and their body over them.
	const feet = $derived(GROUND_Y - look.lift);
</script>

{#snippet turner(x: number, flip: number)}
	<g transform="translate({x} 0) scale({flip} 1)">
		<path class="ink limb" d="M0,{GROUND_Y} L3,76 L6,{GROUND_Y} M3,76 L3,62 M3,64 L10,{HANDS_Y}" />
		<circle class="ink kid" cx="3" cy="55" r="6" />
	</g>
{/snippet}

<svg class="scene" viewBox="0 0 100 100" aria-hidden="true">
	<rect class="ground" x="0" y={GROUND_Y} width="100" height={100 - GROUND_Y} />
	<ellipse class="shadow" cx="50" cy={GROUND_Y + 1} rx={Math.max(4, 8 - look.lift / 4)} ry="1.6" />
	{@render turner(4, 1)}
	{@render turner(96, -1)}
	{#if !look.front}
		<path class="rope" d={rope} />
	{/if}
	<!-- The jumper's legs and body, under their face. -->
	<g transform="rotate({look.tangled ? 12 : 0} 50 {GROUND_Y})">
		<path
			class="ink limb"
			d="M46,{feet} L50,{feet - 10} L54,{feet} M50,{feet - 10} L50,{feet - 22} M44,{feet -
				18} L50,{feet - 20} L56,{feet - 18}"
		/>
		<rect class="ink shirt" x="45.5" y={feet - 22} width="9" height="11" rx="3" />
	</g>
	{#if look.front}
		<path class="rope" d={rope} />
	{/if}
	{#if look.tangled}
		<ellipse class="rope" cx="50" cy={feet - 4} rx="9" ry="3" />
		<ellipse class="rope" cx="50" cy={feet - 8} rx="8" ry="2.6" />
	{/if}
	{#each { length: look.count }, k (k)}
		<circle
			class={['pip', 'ink', k < look.cleared && 'done']}
			cx={50 - (look.count - 1) * 4 + k * 8}
			cy="8"
			r="2.6"
		/>
	{/each}
</svg>
<Head {seat} {side} x={50} y={feet - 29} d={14} tilt={look.tangled ? 14 : 0} />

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
		stroke-linecap: round;
	}

	.ground {
		fill: var(--kit-mint);
		opacity: 0.6;
	}

	.shadow {
		fill: var(--ui-prop-ink);
		opacity: 0.25;
	}

	.limb {
		fill: none;
		stroke-width: 2;
	}

	.kid {
		fill: var(--kit-yellow);
	}

	.shirt {
		fill: var(--kit-coral);
	}

	.rope {
		fill: none;
		stroke: var(--ui-prop-ink);
		stroke-width: 1.8;
		stroke-linecap: round;
	}

	.pip {
		fill: var(--ui-prop-cream);
	}

	.done {
		fill: var(--kit-mint);
	}
</style>
