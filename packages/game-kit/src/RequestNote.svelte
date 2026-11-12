<script lang="ts">
	// What a lobby's requests say of an ask that didn't go through, on the production client's dark
	// note ringed in pink: why the room refused it, or that it got no answer, with "Try again", which
	// sends it again. A screen reader reads it as it shows.
	import GameButton from './GameButton.svelte';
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
	<p>{kit(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}</p>
	{#if note.kind === 'unanswered'}
		<GameButton look="secondary" narrow onclick={onRetry}>{kit('failure.retry')}</GameButton>
	{/if}
</div>

<style>
	/* On one line where it fits, and the button under the text where it doesn't. */
	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 4px 12px;
		padding: 12px 16px;
		border: 1.5px solid var(--kit-pink);
		border-radius: 14px;
		background: var(--kit-note);
		color: #fff;
		font-weight: 600;
		text-align: start;
	}

	p {
		margin: 0;
	}
</style>
