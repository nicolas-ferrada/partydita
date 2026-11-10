<script lang="ts">
	// The audience's icon, as game-kit draws the audience's seat and the production client draws the
	// audience: a crowd, filled in the text's color. Only a look: the words beside it say what it is,
	// so screen readers skip it. Only that icon comes with it, never game-kit's others or its components.
	import { CROWD } from '@partydita/game-kit/crowdIcon';

	let {
		size = 24,
	}: {
		/** Its width and height, in CSS pixels. */
		size?: number;
	} = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
	<path d={CROWD.d} />
</svg>

<style>
	svg {
		flex: none;
		display: block;
		fill: currentColor;
	}
</style>
