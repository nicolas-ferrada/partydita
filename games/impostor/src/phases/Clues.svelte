<script lang="ts">
	// The clues, one turn each, as the production client lists them: the player's card, or in
	// streamer mode a line in its place that it's in the secret card, the lap, every player in the
	// room's order in one group, their clues so far at each row's end, whose turn it is ringed in
	// pink, and under them the player's field on their own turn, or whose turn it is. The host who
	// plays may skip someone else's turn.
	// Someone in the audience, whose seat gives no clue, reads in the card's place that it only votes.
	import { AudienceWait, GameButton, hostSeated, Panel } from '@partydita/game-kit';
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
		note,
	}: {
		view: ImpostorPhaseViews['clues'];
		screen: Screen;
		play: Play;
		/** The player's clue is on its way. */
		sending: boolean;
		/** What the room said of the player's last action. */
		said: AskNote | undefined;
		note: Snippet;
	} = $props();

	const mine = $derived(!screen.watching && view.currentTurn === screen.you);
	const refused = $derived(
		said?.kind === 'refused' && said.ask === 'clue' && said.step === screen.step ? said : undefined,
	);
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
			<li><TurnRow {id} {view} {play} turn={id === view.currentTurn} /></li>
		{/each}
	</ul>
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

	.turn {
		font: var(--ui-text-subheading);
		text-align: center;
	}

	.skip {
		margin-top: var(--ui-space-2);
	}
</style>
