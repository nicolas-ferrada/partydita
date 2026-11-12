<script lang="ts">
	// The question the host's skip asks first, over the match's place, as the production client's:
	// whether to skip the game named as the host pressed, since the round doesn't count and another
	// game comes up, with "Cancel" first, where the focus goes, and "Skip game" in danger's look, since
	// it can't be undone, as game-kit's question before ending the game. Back (Escape, a controller's
	// B) and a tap beside it cancel, as "Cancel" does.
	import { Dialog, GameButton, type GameTranslate, type KitTranslate } from '@partydita/game-kit';
	import type { en } from '../texts/en';

	let {
		t,
		kit,
		game,
		disabled = false,
		claimBack,
		onclose,
		onskip,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		/** The game it skips, by name. */
		game: string;
		/** Skipping can't be pressed now, as while the room opens again. */
		disabled?: boolean;
		/** Takes Back while it shows. Returns the function that gives it up. */
		claimBack: (onBack: () => void) => () => void;
		/** Closes it, skipping nothing. */
		onclose: () => void;
		/** Skips it, once the question has closed. */
		onskip: () => void;
	} = $props();
</script>

<Dialog {claimBack} {onclose}>
	{t('skipAsk', { game })}
	{#snippet actions()}
		<GameButton look="secondary" narrow onclick={onclose}>{kit('kit.cancel')}</GameButton>
		<GameButton
			look="danger"
			narrow
			{disabled}
			onclick={() => {
				onclose();
				onskip();
			}}
		>
			{t('skip')}
		</GameButton>
	{/snippet}
</Dialog>
