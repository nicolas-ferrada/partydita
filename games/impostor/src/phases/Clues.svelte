<script lang="ts">
	// The clues, one turn each, as the production client lists them: the player's card, or in
	// streamer mode a line in its place that it's in the secret card, the lap, every player in the
	// room's order in one group, their clues so far at each row's end, whose turn it is ringed in
	// pink, and under them the player's field on their own turn, or whose turn it is. The host who
	// plays may skip someone else's turn.
	// On a computer, the players are a grid of cards, three to a row, each with their points where
	// the game shows them, and the field, or whose turn it is, sits at the phase's foot.
	// Someone in the audience, whose seat gives no clue, reads in the card's place that it only votes.
	import {
		AudienceWait,
		GameButton,
		hostSeated,
		Panel,
		wholeHeightUnder,
	} from '@partydita/game-kit';
	import {
		impostorSkipTurn,
		impostorSubmitClue,
		type ImpostorPhaseViews,
	} from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { AskNote } from '../asks';
	import Composer from '../parts/Composer.svelte';
	import OwnCard from '../parts/OwnCard.svelte';
	import TurnRow from '../parts/TurnRow.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		said,
		asRound = false,
		note,
	}: {
		view: ImpostorPhaseViews['clues'];
		screen: Screen;
		play: Play;
		/** The player's clue is on its way. */
		sending: boolean;
		/** What the room said of the player's last action. */
		said: AskNote | undefined;
		/** Whether the game plays as a round of a match, whose banner holds the points. */
		asRound?: boolean;
		note: Snippet;
	} = $props();

	const mine = $derived(!screen.watching && view.currentTurn === screen.you);
	const refused = $derived(
		said?.kind === 'refused' && said.ask === 'clue' && said.step === screen.step ? said : undefined,
	);

	// The phase's whole height, at whose foot a computer lays what closes it, for as long as it shows.
	const askWholeHeight = wholeHeightUnder();
	$effect(() => askWholeHeight());
</script>

<div class="phase">
	{#if screen.watching}
		<Panel><p class="watching">{play.t('watching')}</p></Panel>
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
	<ul class="rows">
		{#each view.players as id (id)}
			<li><TurnRow {id} {view} {play} points={asRound ? null : (view.scores[id] ?? 0)} /></li>
		{/each}
	</ul>
	<div class="foot">
		{#if mine}
			{#key `${view.round}:${view.turn}`}
				<Composer
					round={view.round}
					turn={view.turn}
					step={screen.step}
					deadline={screen.deadline}
					live={screen.live}
					{sending}
					{refused}
					{play}
					onsend={(text) => play.send('clue', impostorSubmitClue(view.round, view.turn, text))}
				>
					{@render note()}
				</Composer>
			{/key}
		{:else}
			<p class="turn">{play.t('clues.theirTurn', { name: play.nameOf(view.currentTurn) })}</p>
			{@render note()}
			{#if hostSeated(screen)}
				<div class="skip">
					<GameButton
						look="secondary"
						disabled={!screen.live}
						onclick={() => play.send('skip', impostorSkipTurn(view.round, view.turn))}
					>
						{play.t('clues.skip')}
					</GameButton>
				</div>
			{/if}
		{/if}
	</div>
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
		margin: var(--ui-space-2) 0 var(--ui-space-4);
		padding: 0;
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	.rows > li + li {
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	/* What closes the phase, its items laid out as the phase's own. */
	.foot {
		display: flex;
		flex-direction: column;
	}

	.turn {
		font: var(--ui-text-subheading);
		text-align: center;
	}

	.skip {
		margin-top: var(--ui-space-2);
	}

	/* On a computer, a card each, three to a row, as wide as one another, and what closes the phase
	   at its foot, in the whole height the frame gives the phase, or under the cards where they need
	   more. */
	:global(html[data-layout='computer']) .phase {
		flex: 1 0 auto;
	}

	:global(html[data-layout='computer']) .rows {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--ui-space-3);
		background: none;
	}

	:global(html[data-layout='computer']) .rows > li + li {
		border-top: 0;
	}

	:global(html[data-layout='computer']) .foot {
		margin-top: auto;
	}
</style>
