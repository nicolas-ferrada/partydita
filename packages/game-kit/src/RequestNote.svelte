<script lang="ts">
	// What a lobby's requests say of an ask that didn't go through, in the notice's look: an icon and
	// why the room refused it, or that it got no answer, with "Try again", which sends it again. A
	// screen reader reads it as it shows.
	import GameButton from './GameButton.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import type { LobbyNote } from './lobbyRequests';
	import type { KitTranslate } from './texts';

	let {
		kit,
		note,
		onRetry,
	}: {
		kit: KitTranslate;
		note: LobbyNote;
		/** Sends again the ask that got no answer. */
		onRetry: () => void;
	} = $props();
</script>

<div class="note" role="alert">
	<div class="say">
		<span class="mark"><Icon icon={ICONS.info} size={20} /></span>
		<p>{kit(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}</p>
	</div>
	{#if note.kind === 'unanswered'}
		<GameButton look="secondary" narrow onclick={onRetry}>{kit('failure.retry')}</GameButton>
	{/if}
</div>

<style>
	/* A sheet, lifted: on one line where it fits, and the button under the text where it doesn't. */
	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-1) var(--ui-space-3);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-notice);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-text);
		text-align: start;
	}

	/* Its icon and its words, which keep a line of their own where "Try again" doesn't fit beside them. */
	.say {
		display: flex;
		flex: 1 1 14em;
		align-items: center;
		gap: var(--ui-space-3);
		min-width: 0;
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
