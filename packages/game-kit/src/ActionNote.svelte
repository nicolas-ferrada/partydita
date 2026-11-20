<script lang="ts" generics="Text">
	// What the room said of the player's last action in a game that didn't go through, while the step
	// it was sent on lasts, under a game's controls, in the notice's look: an icon and why it was
	// refused, in the game's own words, or that it got no answer, with "Try again". At the start of its
	// line, or in its middle, as a game whose lines all are.
	import type { AskNote } from './asks';
	import GameButton from './GameButton.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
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
	{#if shown !== undefined}
		<div class="say">
			<span class="mark"><Icon icon={ICONS.info} size={20} /></span>
			<p>{shown.kind === 'refused' ? say(shown.text) : kit('kit.unanswered')}</p>
		</div>
		{#if shown.kind === 'unanswered'}
			<GameButton look="secondary" narrow onclick={onretry}>{kit('kit.retry')}</GameButton>
		{/if}
	{/if}
</div>

<style>
	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
	}

	/* The notice's look: a sheet, lifted, its words in the theme's. */
	.note.said {
		margin-top: var(--ui-space-2);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-notice);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-text);
	}

	.centered {
		justify-content: center;
		text-align: center;
	}

	/* Its icon and its words, which keep a line of their own where "Try again" doesn't fit beside them. */
	.say {
		display: flex;
		flex: 1 1 14em;
		align-items: center;
		gap: var(--ui-space-3);
		min-width: 0;
	}

	.centered .say {
		flex: 0 1 auto;
	}

	.mark {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}

	p {
		min-width: 0;
		margin: 0;
	}
</style>
