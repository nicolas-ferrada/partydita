<script lang="ts">
	// The host's "End game" in a game's header, as the production client's: pink words, which open
	// the question it asks first (`EndGameDialog.svelte`).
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

<GameButton text narrow {disabled} {onclick}>{kit('kit.endGame')}</GameButton>
