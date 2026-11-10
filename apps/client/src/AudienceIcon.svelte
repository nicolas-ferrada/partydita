<script lang="ts">
	// The audience's icon, as game-kit draws the audience's seat and the production client draws the
	// audience: a crowd, filled in the text's color. Only a look: the words beside it say what it is,
	// so screen readers skip it. Only game-kit's icons come with it, never its components.
	import { ICONS } from '@partydita/game-kit/icons';

	let {
		size = 24,
	}: {
		/** Its width and height, in CSS pixels. */
		size?: number;
	} = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
	<path d={ICONS.groups.d} />
</svg>

<style>
	svg {
		flex: none;
		display: block;
		fill: currentColor;
	}
</style>
