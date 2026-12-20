<script lang="ts">
	// The question a drawing's report or the host's hiding of one asks first, over the game's place,
	// in game-kit's dialog: what it asks and what it means, with "Cancel" first, where the focus goes,
	// and its answer in danger's look, since it can't be undone. Back (Escape, a controller's B) and a
	// tap beside it cancel, as "Cancel" does.
	import { Dialog, GameButton, type KitTranslate } from '@partydita/game-kit';

	let {
		kit,
		ask,
		means,
		yes,
		disabled = false,
		claimBack,
		onclose,
		onyes,
	}: {
		kit: KitTranslate;
		/** The question, as its title. */
		ask: string;
		/** What answering it does. */
		means: string;
		/** The answer that does it. */
		yes: string;
		/** It can't be answered now, as while the room opens again. */
		disabled?: boolean;
		/** Takes Back while it shows. Returns the function that gives it up. */
		claimBack: (onBack: () => void) => () => void;
		/** Closes it, doing nothing. */
		onclose: () => void;
		/** Does it, then the question closes. */
		onyes: () => void;
	} = $props();
</script>

<Dialog title={ask} {claimBack} {onclose}>
	{means}
	{#snippet actions()}
		<GameButton look="secondary" narrow onclick={onclose}>{kit('kit.cancel')}</GameButton>
		<GameButton
			look="danger"
			narrow
			{disabled}
			onclick={() => {
				// Before it closes: what it asks about is read from the question that shows.
				onyes();
				onclose();
			}}
		>
			{yes}
		</GameButton>
	{/snippet}
</Dialog>
