<script lang="ts">
	// A player as the clues list them, a row of the clues' group: their avatar, their name, and their
	// clues this round at its end, quieter, a missed turn as "no clue", ringed inside its edge in the
	// tip's pink while it's their turn. Its words say it as a whole to screen readers.
	import { Face } from '@partydita/game-kit';
	import type { ImpostorView } from '@partydita/protocol';
	import type { Play } from '../play';
	import { cluesLine, cluesOf } from '../words';

	let {
		id,
		view,
		play,
		turn = false,
	}: {
		id: string;
		view: Pick<ImpostorView, 'clues'>;
		play: Play;
		/** It's their turn. */
		turn?: boolean;
	} = $props();

	const clues = $derived(cluesOf(view, id));
	const label = $derived(
		[play.labelOf(id), cluesLine(view, id, play.t('noClue'))]
			.filter((part) => part !== '')
			.join(', '),
	);
</script>

<div class={{ row: true, turn }} role="group" aria-label={label}>
	<Face seat={play.seatOf(id)} />
	<span class="name">{play.labelOf(id)}</span>
	{#if clues.length > 0}
		<span class="clues">
			{#each clues as clue, i (i)}
				<span class={{ clue: true, missed: clue === null }} aria-hidden="true">
					{clue ?? play.t('noClue')}
				</span>
			{/each}
		</span>
	{/if}
</div>

<style>
	/* A row of the group, as tall as the design system's rows; its ring drawn inside, so that
	   nothing moves as the turn goes round. */
	.row {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-group);
	}

	.turn {
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-tip);
	}

	.name {
		flex: 1 1 auto;
		min-width: 0;
		overflow: hidden;
		font: var(--ui-text-body);
		font-weight: 700;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* At the row's end, each clue apart from the next, wrapping under one another where they don't
	   fit beside the name, which keeps a few letters. */
	.clues {
		display: flex;
		flex: 0 1 auto;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0 var(--ui-space-2);
		max-width: 65%;
		color: var(--ui-muted);
		font: var(--ui-text-body);
		text-align: end;
		overflow-wrap: anywhere;
	}

	.missed {
		font-style: italic;
	}
</style>
