<script lang="ts">
	// What the room said of the player's last action that didn't go through, while the step it was
	// sent on lasts: why it was refused, or that it got no answer, with "Try again".
	import { Button } from '@partydita/game-kit';
	import type { AskNote } from '../asks';
	import type { Play } from '../play';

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
		<p>{play.t(shown.text)}</p>
	{:else if shown?.kind === 'unanswered'}
		<p>{play.t('unanswered')}</p>
		<Button quiet onclick={onretry}>{play.t('retry')}</Button>
	{/if}
</div>

<style>
	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 8px 12px;
		text-align: center;
	}

	.note.said {
		padding: 10px 14px;
		border-radius: 12px;
		background: rgb(255 93 115 / 22%);
	}

	p {
		margin: 0;
	}
</style>
