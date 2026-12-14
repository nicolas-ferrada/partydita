<script lang="ts">
	// The wheel a public room's lobby shows in its picture's place: the spin's wheel without its
	// stand, a slice for each game a match may bring, in its card's color with its card's picture on
	// it, under the pointer, as big as fits in the middle of the place it's given. It turns slowly,
	// and never stops on a game, since the server picks each round's as the match plays: only its
	// transform moves, which the graphics card does, so the page draws nothing for it; with less
	// motion, it stands still. Only a picture: nothing on it takes a press or the focus, and screen
	// readers hear it once, as the games it holds.
	import { SCENE } from '@partydita/game-kit/card';
	import { PALETTE, PROP } from '@partydita/game-kit/palette';
	import { POINTER, WHEEL_RADIUS } from '../wheelArt';
	import { gameSlices, TURN_ORIGIN, VIEW_BOX, wheelBox, type WheelGame } from './wheelSlices';

	let {
		games,
		label,
	}: {
		/** The games a match may bring, in the wheel's order. */
		games: readonly WheelGame[];
		/** What screen readers hear it as: the games it holds, in the language on screen. */
		label: string;
	} = $props();

	let width = $state(0);
	let height = $state(0);
	const slices = $derived(gameSlices(games));
	const box = $derived(wheelBox(width, height));
</script>

<div class="place" bind:clientWidth={width} bind:clientHeight={height}>
	<div
		class="wheel"
		role="img"
		aria-label={label}
		style:width="{box.width}px"
		style:height="{box.height}px"
	>
		<svg
			class="turn"
			viewBox={VIEW_BOX}
			focusable="false"
			aria-hidden="true"
			style:transform-origin={TURN_ORIGIN}
		>
			{#each slices as slice (slice.id)}
				<path
					d={slice.d}
					fill={slice.fill}
					stroke={PALETTE.ink}
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
			{/each}
			{#each slices as slice (slice.id)}
				<g transform={slice.place}>
					<circle class="glow" cx={SCENE / 2} cy={SCENE / 2 + 2} r={SCENE / 2 - 10} />
					<!-- eslint-disable-next-line svelte/no-at-html-tags -- the game's own card, shapes alone, never anything a player wrote -->
					{@html slice.scene}
				</g>
			{/each}
			<circle r={WHEEL_RADIUS} fill="none" stroke={PALETTE.ink} stroke-width="4" />
		</svg>
		<svg class="over" viewBox={VIEW_BOX} focusable="false" aria-hidden="true">
			<!-- The hub, lit from its top left, and the pointer stay as the wheel turns under them. -->
			<circle r="7" fill={PALETTE.ink} />
			<circle class="light" cx="-2" cy="-2" r="2.2" />
			<path
				d={POINTER}
				fill={PROP.cream}
				stroke={PALETTE.ink}
				stroke-width="3"
				stroke-linejoin="round"
			/>
		</svg>
	</div>
</div>

<style>
	/* The place it's given, the wheel in its middle. */
	.place {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
	}

	/* Its layers in one box: the turning wheel, and the hub and the pointer over it. The turning
	   layer's corners, empty, would sweep past the box as it turns and widen the page: the box cuts
	   them, and nothing drawn reaches its edges. */
	.wheel {
		display: grid;
		flex: none;
		overflow: hidden;
	}

	svg {
		display: block;
		grid-area: 1 / 1;
		width: 100%;
		height: 100%;
	}

	/* A turning layer paints over the boxes that aren't positioned, whatever their order: the hub
	   and the pointer are lifted over it. */
	.over {
		position: relative;
		z-index: 1;
	}

	/* A whole turn in 48 s, clockwise, for as long as it shows, but with less motion. */
	@media (prefers-reduced-motion: no-preference) {
		.turn {
			animation: turn 48s linear infinite;
		}
	}

	@keyframes turn {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}

	/* The soft light behind each picture's middle, as on its tile, and the hub's light. */
	.glow {
		fill: var(--ui-text);
		opacity: 0.17;
	}

	.light {
		fill: var(--ui-text);
	}
</style>
