<script lang="ts">
	// The spin's wheel, its card's, the founder's concept's: a slice for each game it turns through, on
	// its wooden stand under a pointer. Where it turns on this screen, it turns a slice a flip from the
	// spin, on the screen's compositor, with an arc on either side, and rests with the pick's slice
	// under the pointer, where it rests from the start on a screen that comes in after it landed, or
	// with less motion. Only a picture: the names say which game.
	import { PALETTE, PROP } from '@partydita/game-kit/palette';
	import { FLIPS, SPIN_MS, turnAt, turnFrames, type Wheel } from '../wheel';
	import { ARCS, POINTER, slicesOf, STAND, WHEEL_RADIUS } from '../wheelArt';

	let {
		wheel,
		turning,
		elapsed,
		landed,
	}: {
		wheel: Wheel;
		/** It turns on this screen, from the spin to its landing. */
		turning: boolean;
		/** How long since the spin it was as the wheel showed, in milliseconds. */
		elapsed: number;
		/** It has landed. */
		landed: boolean;
	} = $props();

	/** Its square, around the wheel's middle, in its card's units: room for all of it. */
	const VIEW = '-54 -54 108 108';

	const slices = $derived(slicesOf(wheel.games.length));
	const rest = $derived(`rotate(${turnAt(wheel, FLIPS)}deg)`);

	// From where the spin was as it showed, to the pick: the element's own style holds it after.
	const turn = (node: Element): (() => void) | undefined => {
		if (!turning || typeof node.animate !== 'function') return undefined;
		const motion = node.animate(turnFrames(wheel), { duration: SPIN_MS, fill: 'backwards' });
		motion.currentTime = elapsed;
		return () => motion.cancel();
	};
</script>

<div class="wheel" aria-hidden="true">
	<svg viewBox={VIEW} focusable="false">
		{#if turning && !landed}
			{#each ARCS as arc (arc)}
				<path
					class="arc"
					d={arc}
					fill="none"
					stroke-width="3.5"
					stroke-linecap="round"
					opacity="0.9"
				/>
			{/each}
		{/if}
		<path
			d={STAND}
			fill={PROP.wood}
			stroke={PALETTE.ink}
			stroke-width="3.5"
			stroke-linejoin="round"
		/>
	</svg>
	<svg class="disc" viewBox={VIEW} focusable="false" style:transform={rest} {@attach turn}>
		{#each slices as slice, index (index)}
			<path
				d={slice.d}
				fill={slice.fill}
				stroke={PALETTE.ink}
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
		{/each}
		<circle r={WHEEL_RADIUS} fill="none" stroke={PALETTE.ink} stroke-width="4" />
	</svg>
	<svg class="over" viewBox={VIEW} focusable="false">
		<!-- The hub, lit from its top left, stays as the wheel turns under it. -->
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

<style>
	/* Its layers in one square: the stand behind the turning wheel, the hub and the pointer over it.
	   The spin's one picture, big, as the design draws it, within what a short screen leaves. */
	.wheel {
		display: grid;
		width: var(--wheel-side);
		height: var(--wheel-side);
		margin: 0 auto;
		--wheel-side: clamp(96px, 28vh / var(--ui-scale), 232px);
	}

	svg {
		display: block;
		grid-area: 1 / 1;
		width: 100%;
		height: 100%;
	}

	/* The turning wheel, which always carries its turn, paints over the boxes that aren't positioned,
	   whatever their order: the hub and the pointer are lifted over it. */
	.over {
		position: relative;
		z-index: 1;
	}

	/* Its arcs and the hub's light, in the theme's white. */
	.arc {
		stroke: var(--ui-text);
	}

	.light {
		fill: var(--ui-text);
	}
</style>
