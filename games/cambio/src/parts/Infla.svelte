<script lang="ts">
	// ¡Infla!: a pump at the foot, and the balloon on its hose, with the player's face on it, growing
	// while the button is held, toward the dotted outline and the good zone around it. Popped, it
	// bursts; let go short, it goes flat. At level 3, a dot for each balloon, filled as it's done.
	import type { GameSeat } from '@partydita/game-kit';
	import { inflaLook, NOZZLE_Y } from '../looks';
	import type { InflaState } from '../sim';
	import Head from './Head.svelte';

	let {
		before,
		current,
		alpha,
		side,
		seat,
	}: {
		before: InflaState;
		current: InflaState;
		alpha: number;
		side: number;
		seat: GameSeat | undefined;
	} = $props();

	const look = $derived(inflaLook(before, current, alpha));
	// A burst's points around the balloon's middle, as it pops.
	const burst = $derived.by(() => {
		const points: string[] = [];
		for (let k = 0; k < 16; k += 1) {
			const angle = (Math.PI * 2 * k) / 16;
			const r = look.r * (k % 2 === 0 ? 1.15 : 0.55);
			points.push(`${50 + Math.cos(angle) * r},${look.cy + Math.sin(angle) * r}`);
		}
		return points.join(' ');
	});
</script>

<svg class="scene" viewBox="0 0 100 100" aria-hidden="true">
	<!-- The pump, its handle down while held, and its hose to the balloon's mouth. -->
	<path class="hose ink" d="M22,86 Q30,{NOZZLE_Y + 6} 50,{NOZZLE_Y + 2}" />
	<rect class="pump ink" x="14" y="66" width="12" height="24" rx="2" />
	<g transform="translate(0 {look.held ? 6 : 0})">
		<path class="ink rod" d="M20,66 L20,56" />
		<rect class="handle ink" x="12" y="52" width="16" height="5" rx="2.5" />
	</g>
	<!-- The good zone, and the outline to let go on. -->
	<circle
		class="band"
		cx="50"
		cy={look.target.cy}
		r={look.target.r}
		stroke-width={look.target.band * 2}
	/>
	<circle class="outline" cx="50" cy={look.target.cy} r={look.target.r} />
	{#if look.popped}
		<polygon class="burst ink" points={burst} />
	{:else if look.flat}
		<ellipse class="balloon ink" cx="50" cy={NOZZLE_Y - 3} rx={Math.max(8, look.r * 1.3)} ry="4" />
	{:else}
		<ellipse class="balloon ink" cx="50" cy={look.cy} rx={look.r} ry={look.r * 1.06} />
		<path class="knot ink" d="M50,{NOZZLE_Y - 2} l-3,4 h6 z" />
	{/if}
	{#if look.count > 1}
		{#each { length: look.count }, k (k)}
			<circle
				class={['pip', 'ink', k < look.done && 'done']}
				cx={88 - (look.count - 1 - k) * 8}
				cy="10"
				r="3"
			/>
		{/each}
	{/if}
</svg>
{#if !look.popped && !look.flat}
	<Head {seat} {side} x={50} y={look.cy} d={Math.max(8, look.r * 0.9)} />
{:else}
	<Head
		{seat}
		{side}
		x={50}
		y={look.flat ? NOZZLE_Y - 10 : look.cy}
		d={12}
		tilt={look.popped ? -20 : 15}
	/>
{/if}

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
		stroke-width: 1.2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.hose {
		fill: none;
		stroke-width: 1.6;
	}

	.pump {
		fill: var(--kit-sky);
	}

	.rod {
		fill: none;
	}

	.handle {
		fill: var(--kit-yellow);
	}

	.band {
		fill: none;
		stroke: var(--kit-mint);
		opacity: 0.45;
	}

	.outline {
		fill: none;
		stroke: var(--ui-prop-cream);
		stroke-width: 1;
		stroke-dasharray: 3 3;
	}

	.balloon,
	.knot {
		fill: var(--kit-pink);
	}

	.burst {
		fill: var(--kit-yellow);
	}

	.pip {
		fill: var(--ui-prop-cream);
	}

	.done {
		fill: var(--kit-mint);
	}
</style>
