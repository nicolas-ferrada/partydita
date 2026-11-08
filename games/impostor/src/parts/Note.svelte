<script lang="ts">
	// What the room said of the player's last action that didn't go through, while the step it was
	// sent on lasts, as the production client's line under the clue's field: in yellow, why it was
	// refused, or that it got no answer, with "Try again".
	import { GameButton } from '@partydita/game-kit';
	import type { AskNote } from '../asks';
	import type { Play } from '../play';
	import { sayRefusal } from '../refusals';

	let {
		note,
		step,
		play,
		onretry,
	}: {
		note: AskNote | undefined;
		/** The step on screen: a note from an earlier one is over. */
		step: number;
		play: Play;
		onretry: () => void;
	} = $props();

	const shown = $derived(note?.step === step ? note : undefined);
</script>

<!-- There while it says nothing, so that a screen reader reads it as it shows. -->
<div class={{ note: true, said: shown !== undefined }} role="alert">
	{#if shown?.kind === 'refused'}
		<p>{sayRefusal(play.t, shown.text)}</p>
	{:else if shown?.kind === 'unanswered'}
		<p>{play.t('unanswered')}</p>
		<GameButton text narrow onclick={onretry}>{play.t('retry')}</GameButton>
	{/if}
</div>

<style>
	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 8px;
		color: var(--kit-yellow);
	}

	.note.said {
		padding-top: 8px;
	}

	p {
		margin: 0;
	}
</style>
