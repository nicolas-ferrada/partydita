<script lang="ts">
	// The host's "End game" in a game's header, as the production client's: a small secondary button,
	// which opens the question it asks first (`EndGameDialog.svelte`), whose own "End game", the one
	// that can't be undone, is in danger's look.
	import GameButton from './GameButton.svelte';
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

<GameButton look="secondary" small narrow {disabled} {onclick}>{kit('kit.endGame')}</GameButton>
