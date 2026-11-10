<script lang="ts">
	// An achievement's icon, by its id, a trophy for one this app doesn't know, filled in the text's
	// color, as a look beside its name: screen readers skip it.
	import { achievementIcon } from './achievementIcons';

	let {
		id,
		size = 24,
	}: {
		/** The achievement's id, as the server gives it. */
		id: string;
		/** Its width and height, in CSS pixels. */
		size?: number;
	} = $props();
</script>

<svg
	class="icon"
	viewBox="0 0 24 24"
	width={size}
	height={size}
	aria-hidden="true"
	focusable="false"
>
	<path d={achievementIcon(id)} />
</svg>

<style>
	.icon {
		flex: none;
		display: block;
		fill: currentColor;
	}
</style>
