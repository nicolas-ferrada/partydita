<script lang="ts" generics="Text">
	// What the room said of the player's last action in a game that didn't go through, while the step
	// it was sent on lasts, as the production client's line under a game's controls: in yellow, why it
	// was refused, in the game's own words, or that it got no answer, with "Try again". At the start
	// of its line, or in its middle, as a game whose lines all are.
	import type { AskNote } from './asks';
	import GameButton from './GameButton.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		note,
		step,
		say,
		onretry,
		centered = false,
	}: {
		kit: KitTranslate;
		note: AskNote<string, Text> | undefined;
		/** The step on screen: a note from an earlier one is over. */
		step: number;
		/** A refusal's text, in the game's own words. */
		say: (text: Text) => string;
		/** Sends again the action that got no answer. */
		onretry: () => void;
		/** In the middle of its line. */
		centered?: boolean;
	} = $props();

	const shown = $derived(note?.step === step ? note : undefined);
</script>

<!-- There while it says nothing, so that a screen reader reads it as it shows. -->
<div class={{ note: true, said: shown !== undefined, centered }} role="alert">
	{#if shown?.kind === 'refused'}
		<p>{say(shown.text)}</p>
	{:else if shown?.kind === 'unanswered'}
		<p>{kit('kit.unanswered')}</p>
		<GameButton look="secondary" narrow onclick={onretry}>{kit('kit.retry')}</GameButton>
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

	.centered {
		justify-content: center;
		text-align: center;
	}

	p {
		margin: 0;
	}
</style>
