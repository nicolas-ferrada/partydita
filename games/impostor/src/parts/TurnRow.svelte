<script lang="ts">
	// A player as the clues show them: their avatar, their name, and their clues this round, a missed
	// turn as "no clue", ringed inside its edge in the tip's pink while it's their turn. Its words say
	// it as a whole to screen readers. On a phone, a row of the clues' group, the clues at its end,
	// quieter, or at a table too long for that, a card two to a row, the clues under the name. On a computer, a card of the clues' grid: the name with their points at its end, and
	// under it the clues, big, or, until they have one, that they're writing one or wait for their
	// turn; its words say it's their turn all the same, which the ring shows.
	import { Face, pointsOf } from '@partydita/game-kit';
	import type { ImpostorView } from '@partydita/protocol';
	import type { Play } from '../play';
	import { clueWaitOf, cluesLine, cluesOf } from '../words';

	let {
		id,
		view,
		play,
		points,
		paired = false,
	}: {
		id: string;
		view: Pick<ImpostorView, 'clues' | 'currentTurn' | 'order'>;
		play: Play;
		/** Their points, which a computer's card shows, or null where the game shows none. */
		points: number | null;
		/** On a phone, a card two to a row, the clues under the name, rather than a row of the group. */
		paired?: boolean;
	} = $props();

	const clues = $derived(cluesOf(view, id));
	const wait = $derived(clueWaitOf(view, id));
	const turn = $derived(wait === 'writing');
	const scored = $derived(points === null ? '' : pointsOf(play.kit, points));
	const waits = $derived(wait === null ? '' : play.t(`clues.${wait}`));
	const label = $derived(
		[play.labelOf(id), scored, cluesLine(view, id, play.t('noClue')), waits]
			.filter((part) => part !== '')
			.join(', '),
	);
</script>

<div class={{ row: true, turn, paired }} role="group" aria-label={label}>
	<Face seat={play.seatOf(id)} />
	<span class="name">{play.labelOf(id)}</span>
	{#if scored !== ''}
		<span class="points" aria-hidden="true">{scored}</span>
	{/if}
	{#if clues.length > 0}
		<span class="clues">
			{#each clues as clue, i (i)}
				<span class={{ clue: true, missed: clue === null }} aria-hidden="true">
					{clue ?? play.t('noClue')}
				</span>
			{/each}
		</span>
	{:else if waits !== ''}
		<span class="wait"><span class="words" aria-hidden="true">{waits}</span></span>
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

	/* A phone's row has neither the points nor the wait: the computer's card shows them. */
	.points,
	.wait {
		display: none;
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

	/* Two to a row on a phone: a card, its clues on a line of their own under the face and the name. */
	:global(html:not([data-layout='computer'])) .paired {
		flex-wrap: wrap;
		align-content: center;
		gap: var(--ui-space-1) var(--ui-space-2);
		height: 100%;
		padding: var(--ui-space-2) var(--ui-space-3);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	:global(html:not([data-layout='computer'])) .paired .clues {
		flex-basis: 100%;
		justify-content: flex-start;
		max-width: none;
		color: var(--ui-text);
		text-align: start;
	}

	/* On a computer, a card of its own in the grid: the face, the name and the points on its first
	   line, the points at its end, or on a line of their own where a long name leaves them no room;
	   under them the clues, big, one after another with a dot between any two, or what it says while
	   it has none to show, quieter. A name longer than the whole line goes on to the next rather than
	   being cut. */
	:global(html[data-layout='computer']) .row {
		flex-wrap: wrap;
		align-content: flex-start;
		gap: var(--ui-space-2);
		height: 100%;
		padding: var(--ui-space-3) var(--ui-space-4) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	:global(html[data-layout='computer']) .name {
		white-space: normal;
		overflow-wrap: anywhere;
	}

	:global(html[data-layout='computer']) .points {
		display: block;
		margin-inline-start: auto;
		color: var(--ui-muted);
		font: var(--ui-text-label);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	/* The clues' line, or what the card says until there's one, a line of the clues' type at least,
	   so that the card keeps its height as the first clue, or a missed turn, takes the line's place. */
	:global(html[data-layout='computer']) .clues {
		flex-basis: 100%;
		justify-content: flex-start;
		max-width: none;
		min-height: 1lh;
		color: var(--ui-text);
		font: var(--ui-text-heading);
		text-align: start;
	}

	:global(html[data-layout='computer']) .clue + .clue::before {
		content: '· ';
		color: var(--ui-muted);
	}

	:global(html[data-layout='computer']) .missed {
		color: var(--ui-muted);
		font: var(--ui-text-body);
		font-style: italic;
		line-height: inherit;
	}

	:global(html[data-layout='computer']) .wait {
		display: flex;
		flex-basis: 100%;
		min-height: 1lh;
		color: var(--ui-muted);
		font: var(--ui-text-heading);
	}

	:global(html[data-layout='computer']) .wait > .words {
		font: var(--ui-text-body);
	}
</style>
