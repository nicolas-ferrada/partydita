<script lang="ts">
	// The question the host's "End game" asks first, over the game's place, as the production
	// client's: whether to end the game for everyone, with "Cancel" first, where the focus goes, and
	// "End game" in danger's look, since it can't be undone. Back (Escape, a controller's B) and a tap
	// beside it cancel, as "Cancel" does.
	import Dialog from './Dialog.svelte';
	import GameButton from './GameButton.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		disabled = false,
		claimBack,
		onclose,
		onend,
	}: {
		kit: KitTranslate;
		/** Ending can't be pressed now, as while the room opens again. */
		disabled?: boolean;
		/** Takes Back while it shows. Returns the function that gives it up. */
		claimBack?: ((onBack: () => void) => () => void) | undefined;
		/** Closes it, ending nothing. */
		onclose: () => void;
		/** Ends the game, once the question has closed. */
		onend: () => void;
	} = $props();
</script>

<Dialog {claimBack} {onclose}>
	{kit('kit.endAsk')}
	{#snippet actions()}
		<GameButton look="secondary" narrow onclick={onclose}>{kit('kit.cancel')}</GameButton>
		<GameButton
			look="danger"
			narrow
			{disabled}
			onclick={() => {
				onclose();
				onend();
			}}
		>
			{kit('kit.endGame')}
		</GameButton>
	{/snippet}
</Dialog>
