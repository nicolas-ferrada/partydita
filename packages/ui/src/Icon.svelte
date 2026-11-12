<script lang="ts">
	// One of the chrome's icons, in the words' color around it, drawn in the design's round strokes,
	// or filled, as Play's. Only a look: the words or the label beside it say what it is, so screen
	// readers skip it.
	import { ICONS, type IconName } from './icons';

	let {
		name,
		small = false,
		filled = false,
	}: {
		name: IconName;
		/** As in a chip, or at a row's end. */
		small?: boolean;
		/** Filled in its color as well as drawn, as Play's triangle. */
		filled?: boolean;
	} = $props();
</script>

<svg class={{ icon: true, small, filled }} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
	{#each ICONS[name] as d, i (i)}
		<path {d} />
	{/each}
</svg>

<style>
	.icon {
		display: block;
		flex: none;
		width: var(--ui-size-icon);
		height: var(--ui-size-icon);
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.small {
		width: var(--ui-size-icon-small);
		height: var(--ui-size-icon-small);
	}

	.filled {
		fill: currentColor;
	}
</style>
