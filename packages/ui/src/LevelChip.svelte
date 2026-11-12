<script lang="ts">
	// A member's level after their name, on a chip no taller than the name's line. Its words come from
	// whoever draws it, so that a game's lobby, which has only game-kit's texts, draws the same chip
	// as the app: the short ones it shows, and the full ones screen readers hear in their place.
	import Chip from './Chip.svelte';

	let {
		text,
		label,
	}: {
		/** What it shows, as "Lv 7". */
		text: string;
		/** What screen readers hear instead, as "Level 7". */
		label: string;
	} = $props();
</script>

<Chip {text} {label} inline />
