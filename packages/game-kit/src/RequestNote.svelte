<script lang="ts">
	// What a lobby's requests say of an ask that didn't go through: why the room refused it, or that
	// it got no answer, with "Try again", which sends it again. A screen reader reads it as it shows.
	import { Button } from '@partydita/ui';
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
		<Button quiet onclick={onRetry}>{kit('failure.retry')}</Button>
	{/if}
</div>

<style>
	/* On one line where it fits, and the button under the text where it doesn't. */
	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 12px;
		padding: 8px 12px;
		border-radius: 12px;
		background: rgb(255 255 255 / 10%);
	}

	p {
		margin: 0;
	}
</style>
