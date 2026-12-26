<script lang="ts">
	// The discussion, when the options have one, as the production client's: the player's card, or
	// in streamer mode a line in its place that it's in the secret card, on a computer, a big
	// countdown to the vote in numbers, which a phone's header says already, and every player in the room's order with their clues, whom the player points at
	// ringed as anything picked, and how many point at each, never who. A tap points, and a tap on
	// the same one takes it back. "Ready to vote" stays under what scrolls (ReadyFoot.svelte).
	// Someone in the audience, whose seat
	// neither points nor says it's ready, reads in the card's place that it only votes, and has the
	// rows as one who watches does. On a phone, a table of more than
	// four is two to a row; on a computer, the players are a grid of cards, three to a row.
	import { AudienceWait, BigCountdown, watchingLineOf } from '@partydita/game-kit';
	import { impostorMarkSuspect, type ImpostorPhaseViews } from '@partydita/protocol';
	import { suspectOf, suspicionsOn } from '../ballot';
	import ClueRow from '../parts/ClueRow.svelte';
	import OwnCard from '../parts/OwnCard.svelte';
	import type { Play } from '../play';
	import { crowded } from '../rows';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		marking,
	}: {
		view: ImpostorPhaseViews['discussion'];
		screen: Screen;
		play: Play;
		/** A mark is on its way. */
		marking: boolean;
	} = $props();

	const counts = $derived(suspicionsOn(view));
	const marked = $derived(suspectOf(view, screen.you));
	// Neither one who watches nor the audience's seat points or says it's ready.
	const idle = $derived(screen.watching || screen.detective);

	const mark = (id: string): void => {
		play.send('mark', impostorMarkSuspect(view.round, marked === id ? null : id));
	};
</script>

<div class="phase">
	{#if screen.detective}
		<AudienceWait text={play.t('audience.detective')} />
	{:else if !screen.watching}
		<OwnCard
			card={screen.card}
			hideWord={view.options.hideWord}
			{play}
			streamerMode={screen.streamerMode}
		/>
	{/if}
	<div class="countdown">
		<BigCountdown
			label={play.t('discussion.startsIn')}
			deadline={screen.deadline}
			clock={play.clock}
		/>
	</div>
	{#if !screen.detective}
		<p class="who">
			{screen.watching
				? watchingLineOf(screen, play.t('watching'), play.kit)
				: play.t('discussion.who')}
		</p>
	{/if}
	<ul class={{ rows: true, paired: crowded(view.players.length) }}>
		{#each view.players as id (id)}
			<li>
				<ClueRow
					{id}
					{view}
					{play}
					highlight={id === marked}
					suspicions={counts.get(id) ?? 0}
					{...idle || id === screen.you
						? {}
						: { onpick: () => mark(id), disabled: !screen.live || marking }}
				/>
			</li>
		{/each}
	</ul>
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
	}

	/* On a computer alone: a phone's header has the same time in its chip, and the players need the
	   height. */
	.countdown {
		display: none;
	}

	:global(html[data-layout='computer']) .countdown {
		display: block;
		margin-top: var(--ui-space-3);
	}

	.who {
		margin: var(--ui-space-4) 0 var(--ui-space-2);
		font: var(--ui-text-subheading);
	}

	.rows {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	:global(html:not([data-layout='computer'])) .paired {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	/* Half as wide, a card has no room for how many point at them beside the name and the clues: on
	   a line of its own under them, its words whole. */
	:global(html:not([data-layout='computer'])) .paired :global(.row) {
		flex-wrap: wrap;
		row-gap: var(--ui-space-2);
	}

	:global(html:not([data-layout='computer'])) .paired :global(.who) {
		flex-basis: 50%;
	}

	/* On a computer, a card each, three to a row, as tall as one another. */
	:global(html[data-layout='computer']) .rows {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--ui-space-3);
	}

	/* On a phone turned sideways, three to a row, so that a full table shows with little scrolling. */
	:global(html[data-sideways]) .rows {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	:global(html[data-sideways]) .who {
		margin-top: var(--ui-space-2);
	}
</style>
