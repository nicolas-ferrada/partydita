<script lang="ts">
	// That someone streams: the live chip, after their name, no taller than its line. Its words come
	// from whoever draws it: the short one it shows, and the full ones screen readers hear in its
	// place, which say who or what is live.
	import Chip from './Chip.svelte';

	let {
		text,
		label,
	}: {
		/** What it shows, as "Live". */
		text: string;
		/** What screen readers hear instead, as "Luna is live". */
		label: string;
	} = $props();
</script>

<Chip {text} {label} live inline />
