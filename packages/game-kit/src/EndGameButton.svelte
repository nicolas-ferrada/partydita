<script lang="ts">
	// The host's "End game" in a game's header: round, a cross alone, on a phone, where its words took a
	// row of the header by themselves, over every phase; and its words beside the cross on a computer. It
	// opens the question it asks first (`EndGameDialog.svelte`), whose own "End game", the one
	// that can't be undone, is in danger's look.
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';
	import type { KitTranslate } from './texts';

	let {
		kit,
		disabled = false,
		onclick,
	}: {
		kit: KitTranslate;
		/** Can't be pressed now, as while the room opens again or the end is on its way. */
		disabled?: boolean;
		/** Asks first. */
		onclick: () => void;
	} = $props();
</script>

<IconButton
	icon={ICONS.close}
	label={kit('kit.endGame')}
	haspopup="dialog"
	words
	{disabled}
	{onclick}
/>
