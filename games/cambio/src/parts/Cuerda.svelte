<script lang="ts">
	// ¡Salta!: the game's other players turn a rope, up to two, a post holding its end where there's
	// no one, and the star jumps in the middle as it comes under their feet, stretching as it rises
	// and squashing as it lands. The rope swings behind them over the top of its turn and in front of
	// them under it; tangled, it wraps around their legs. A dot for each pass, filled as it's
	// cleared. With less motion asked for, the star jumps without stretching or squashing.
	import CharacterFigure from '@partydita/game-kit/CharacterFigure';
	import type { Character } from '@partydita/protocol';
	import { cuerdaLook, HANDS, STAGE_VIEW } from '../looks';
	import type { Pose } from '../reaction';
	import type { CuerdaState } from '../sim';
	import Star from './Star.svelte';

	let {
		before,
		current,
		alpha,
		star,
		pose,
		turners,
	}: {
		before: CuerdaState;
		current: CuerdaState;
		alpha: number;
		/** What the star wears, or null where no one's drawn. */
		star: Character | null;
		pose: Pose;
		/** What the rope's turners wear, at its left end and its right, or null for a post. */
		turners: readonly [Character | null, Character | null];
	} = $props();

	const look = $derived(cuerdaLook(before, current, alpha));
	const rope = $derived(`M${HANDS.left} ${HANDS.y}Q180 ${look.controlY} ${HANDS.right} ${HANDS.y}`);
	// Each end: where its turner stands, and where the rope's tied to a post without one.
	const ENDS = [
		{ x: 6, hand: HANDS.left },
		{ x: 270, hand: HANDS.right },
	] as const;
	// The jumper's drawing is 0.8 times the stage's units.
	const JUMPER = 0.8;
</script>

<svg class="scene" viewBox={STAGE_VIEW} aria-hidden="true">
	<rect class="ground" x="0" y="250" width="360" height="50" />
	{#each ENDS as { x, hand }, k (k)}
		{@const turner = turners[k] ?? null}
		{#if turner !== null}
			<g transform="translate({x} 157) scale(0.7)"><CharacterFigure character={turner} /></g>
		{:else}
			<rect class="ink post" x={hand - 6} y="212" width="12" height="38" rx="3" stroke-width="3" />
		{/if}
	{/each}
	{#if !look.front}
		<path class="rope" d={rope} />
	{/if}
	<ellipse class="shadow" cx="180" cy="251" rx="34" ry="5" />
	{#if star !== null}
		<g transform="translate(132 144) scale({JUMPER})">
			<g
				class={['lift', look.passed && 'landing']}
				style:transform="translateY({-look.lift / JUMPER}px)"
			>
				<g class="jumper" style:transform="scale({look.squash.x}, {look.squash.y})">
					<Star character={star} {pose} />
				</g>
			</g>
		</g>
	{/if}
	{#if look.front}
		<path class="rope" d={rope} />
	{/if}
	{#each ENDS as { hand }, k (k)}
		{#if (turners[k] ?? null) === null}
			<circle class="ink knot" cx={hand} cy={HANDS.y} r="5" stroke-width="2.5" />
		{/if}
	{/each}
	{#if look.tangled}
		<ellipse class="rope" cx="180" cy="240" rx="34" ry="7" />
		<ellipse class="rope" cx="180" cy="228" rx="30" ry="6" />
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

	.ground {
		fill: var(--ui-sunken);
	}

	.post {
		fill: var(--ui-prop-wood);
	}

	.knot {
		fill: var(--kit-yellow);
	}

	.rope {
		fill: none;
		stroke: var(--kit-yellow);
		stroke-width: 5;
		stroke-linecap: round;
	}

	.shadow {
		fill: var(--ui-prop-ink);
		opacity: 0.35;
	}

	.jumper {
		transform-box: fill-box;
		transform-origin: 50% 100%;
	}

	.pip {
		fill: var(--ui-prop-cream);
	}

	.done {
		fill: var(--kit-mint);
	}

	/* Cleared in the air, it comes down to jump for joy. */
	@media (prefers-reduced-motion: no-preference) {
		.landing {
			transition: transform 0.2s ease-in;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.jumper {
			transform: none !important;
		}
	}
</style>
