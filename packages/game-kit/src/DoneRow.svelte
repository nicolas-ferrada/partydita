<script lang="ts">
	// Who has done what the step asks, never what, as the production client's row: its words, as
	// "3/4 answered", then the faces of who did it, in the view's order, wrapping and centered. Its
	// count is who's ready's (`done.ts`), and the game says its words.
	import type { GameSeat } from './context';
	import { doneOf } from './done';
	import Face from './Face.svelte';
	import type { ReadyCount } from './ready';

	let {
		players,
		done,
		seatOf,
		words,
	}: {
		/** Who the step asks it of: the view's seated players. */
		players: readonly string[];
		/** Who did it, in the view's order. */
		done: readonly string[];
		seatOf: (id: string) => GameSeat | undefined;
		/** The row's words for its count, in the game's texts. */
		words: (count: ReadyCount) => string;
	} = $props();

	const row = $derived(doneOf({ players, done }, seatOf));
</script>

<div class="done">
	<span class="words">{words(row.count)}</span>
	{#each row.by as id (id)}
		<Face seat={seatOf(id)} size={22} />
	{/each}
</div>

<style>
	/* The production client's wrap: 4 px between any two, and after its words a 4 px gap of its own,
	   between two of those. */
	.done {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
	}

	/* Quieter words, which read on the sky's foot under the bokeh, as white at 70% doesn't. */
	.words {
		margin-inline-end: var(--ui-space-2);
		color: var(--ui-muted);
	}
</style>
