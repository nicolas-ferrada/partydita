<script lang="ts">
	// An icon, filled in the text's color, as a look beside the words that say what it means: screen
	// readers skip it.
	import type { IconShape } from './icons';

	let {
		icon,
		size = 24,
	}: {
		icon: IconShape;
		/** Its width and height, in CSS pixels. */
		size?: number;
	} = $props();
</script>

<svg
	class="icon"
	viewBox={icon.viewBox ?? '0 0 24 24'}
	width={size}
	height={size}
	aria-hidden="true"
	focusable="false"
>
	<path d={icon.d} />
</svg>

<style>
	.icon {
		flex: none;
		display: block;
		fill: currentColor;
	}
</style>
