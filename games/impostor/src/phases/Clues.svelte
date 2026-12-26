<script lang="ts">
	// The clues, one turn each, as the production client lists them: the player's card, or in
	// streamer mode a line in its place that it's in the secret card, the lap, and every player in the
	// room's order in one group, their clues so far at each row's end, whose turn it is ringed in
	// pink. The field, or whose turn it is, stays under what scrolls (ClueFoot.svelte).
	// On a phone, a table of more than four is two to a row, each one's clues under their name, so that
	// a full table's clues read with little scrolling. On a computer, the players are a grid of cards,
	// three to a row, each with their points where the game shows them.
	// Someone in the audience, whose seat gives no clue, reads in the card's place that it only votes.
	import { AudienceWait, Panel, watchingLineOf } from '@partydita/game-kit';
	import type { ImpostorPhaseViews } from '@partydita/protocol';
	import OwnCard from '../parts/OwnCard.svelte';
	import TurnRow from '../parts/TurnRow.svelte';
	import type { Play } from '../play';
	import { crowded } from '../rows';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		asRound = false,
	}: {
		view: ImpostorPhaseViews['clues'];
		screen: Screen;
		play: Play;
		/** Whether the game plays as a round of a match, whose banner holds the points. */
		asRound?: boolean;
	} = $props();

	const paired = $derived(crowded(view.players.length));
</script>

<div class="phase">
	{#if screen.watching}
		<Panel><p class="watching">{watchingLineOf(screen, play.t('watching'), play.kit)}</p></Panel>
	{:else if screen.detective}
		<AudienceWait text={play.t('audience.detective')} />
	{:else}
		<OwnCard
			card={screen.card}
			hideWord={view.options.hideWord}
			{play}
			streamerMode={screen.streamerMode}
		/>
	{/if}
	<p class="lap">
		{play.t('clues.lap', { lap: Math.min(Math.max(view.lap, 1), view.laps), laps: view.laps })}
	</p>
	<ul class={{ rows: true, paired }}>
		{#each view.players as id (id)}
			<li>
				<TurnRow {id} {view} {play} {paired} points={asRound ? null : (view.scores[id] ?? 0)} />
			</li>
		{/each}
	</ul>
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
	}

	p {
		margin: 0;
	}

	.watching {
		font: var(--ui-text-label);
		text-align: center;
	}

	.lap {
		margin-top: var(--ui-space-3);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* One group of rows on a card, each apart from the next by a line. */
	.rows {
		margin: var(--ui-space-2) 0 0;
		padding: 0;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	.rows > li + li {
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* Two to a row, a card each, as a phone has room for a full table. */
	:global(html:not([data-layout='computer'])) .paired {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-2);
		background: none;
	}

	:global(html:not([data-layout='computer'])) .paired > li + li {
		border-top: 0;
	}

	/* On a computer, a card each, three to a row, as wide as one another, and what closes the phase
	   under them. */
	:global(html[data-layout='computer']) .rows {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--ui-space-3);
		background: none;
	}

	:global(html[data-layout='computer']) .rows > li + li {
		border-top: 0;
	}

	/* On a phone turned sideways, three to a row, so that the clues show over the field. */
	:global(html[data-sideways]) .rows {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--ui-space-2);
		background: none;
	}

	:global(html[data-sideways]) .rows > li + li {
		border-top: 0;
	}

	:global(html[data-sideways]) .lap {
		margin-top: var(--ui-space-2);
	}
</style>
