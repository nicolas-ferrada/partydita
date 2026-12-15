<script lang="ts">
	// The discussion, when the options have one, as the production client's: the player's card, or
	// in streamer mode a line in its place that it's in the secret card, a big countdown to the vote
	// in numbers, and every player in the room's order with their clues, whom the player points at
	// ringed as anything picked, and how many point at each, never who. A tap points, and a tap on
	// the same one takes it back. "Ready to vote" says how many are; the host who plays may open the
	// vote at once. Someone in the audience, whose seat
	// neither points nor says it's ready, reads in the card's place that it only votes, and has the
	// rows as one who watches does. On a computer, the players are a grid of cards, three to a row.
	import {
		AudienceWait,
		BigCountdown,
		GameButton,
		hostSeated,
		watchingLineOf,
	} from '@partydita/game-kit';
	import {
		impostorMarkSuspect,
		impostorReadyToVote,
		impostorStartVote,
		type ImpostorPhaseViews,
	} from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { suspectOf, suspicionsOn } from '../ballot';
	import ClueRow from '../parts/ClueRow.svelte';
	import OwnCard from '../parts/OwnCard.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		waiting,
		note,
	}: {
		view: ImpostorPhaseViews['discussion'];
		screen: Screen;
		play: Play;
		/** A mark or "Ready to vote" is on its way. */
		waiting: { readonly mark: boolean; readonly ready: boolean };
		note: Snippet;
	} = $props();

	const counts = $derived(suspicionsOn(view));
	const marked = $derived(suspectOf(view, screen.you));
	const ready = $derived(view.ready.includes(screen.you));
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
	<ul class="rows">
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
						: { onpick: () => mark(id), disabled: !screen.live || waiting.mark }}
				/>
			</li>
		{/each}
	</ul>
	{@render note()}
	{#if !idle}
		<div class="ready">
			<GameButton
				disabled={ready || !screen.live || waiting.ready}
				onclick={() => play.send('ready', impostorReadyToVote(view.round))}
			>
				{play.t('discussion.ready', { ready: view.ready.length, total: view.players.length })}
			</GameButton>
		</div>
	{/if}
	{#if hostSeated(screen)}
		<div class="now">
			<GameButton
				look="secondary"
				disabled={!screen.live}
				onclick={() => play.send('startVote', impostorStartVote(view.round))}
			>
				{play.t('discussion.voteNow')}
			</GameButton>
		</div>
	{/if}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
	}

	.countdown {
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

	.ready {
		margin-top: var(--ui-space-4);
	}

	.now {
		margin-top: var(--ui-space-2);
	}

	/* On a computer, a card each, three to a row, as tall as one another. */
	:global(html[data-layout='computer']) .rows {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--ui-space-3);
	}
</style>
