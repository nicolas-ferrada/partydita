<script lang="ts">
	// The audience's icon: a person in front of two others, in the text's color, drawn here with round
	// strokes in a 24-unit square, as the room's other icons are. Only a look: the words beside it say
	// what it is, so screen readers skip it.
	let {
		size = 24,
	}: {
		/** Its width and height, in CSS pixels. */
		size?: number;
	} = $props();
</script>

<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
	<circle cx="12" cy="8" r="3" />
	<path d="M6.5 19.5a5.5 5.5 0 0 1 11 0" />
	<circle cx="5" cy="10.5" r="2" />
	<path d="M1.5 18a3.5 3.5 0 0 1 4.4-3.4" />
	<circle cx="19" cy="10.5" r="2" />
	<path d="M22.5 18a3.5 3.5 0 0 0-4.4-3.4" />
</svg>

<style>
	svg {
		flex: none;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
