<script lang="ts">
	// That someone is on Partydita's team: the team's chip, after their name, no taller than its line.
	// Its words come from whoever draws it: the short ones it shows, and the full ones screen readers
	// hear in their place.
	import Chip from './Chip.svelte';

	let {
		text,
		label,
	}: {
		/** What it shows, as "DEV". */
		text: string;
		/** What screen readers hear instead, as "Partydita team". */
		label: string;
	} = $props();
</script>

<Chip {text} {label} team inline />
