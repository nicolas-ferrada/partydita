<script lang="ts">
	// The clues, one turn each, as the production client lists them: the player's card, or in
	// streamer mode a line in its place that it's in the secret card, the lap, every player in the
	// room's order in one group, their clues so far at each row's end, whose turn it is ringed in
	// pink, and under them the player's field on their own turn, or whose turn it is, in one place
	// that keeps the larger of the two through everyone's turns, so that nothing moves as the turn
	// comes to the player and goes on; the first time, a tip over the field, whose room stays to the
	// round's end. The host who plays may skip someone else's turn.
	// On a computer, the players are a grid of cards, three to a row, each with their points where
	// the game shows them, and the field, or whose turn it is, right under them.
	// Someone in the audience, whose seat gives no clue, reads in the card's place that it only votes.
	import {
		AudienceWait,
		GameButton,
		hostSeated,
		Panel,
		takeTip,
		Tip,
		watchingLineOf,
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
	import { turnCame } from '../words';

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
	// One who gives clues this round, whose field keeps its place through everyone's turns.
	const gives = $derived(!screen.watching && view.order.includes(screen.you));
	// Their turn came this round: the first-time tip's moment, from then to the round's end.
	const spoke = $derived(gives && turnCame(view, screen.you));
	// They wrote in the field: the tip goes.
	let wrote = $state(false);
	const refused = $derived(
		said?.kind === 'refused' && said.ask === 'clue' && said.step === screen.step ? said : undefined,
	);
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
	<ul class="rows">
		{#each view.players as id (id)}
			<li><TurnRow {id} {view} {play} points={asRound ? null : (view.scores[id] ?? 0)} /></li>
		{/each}
	</ul>
	<div class="foot">
		{#if gives}
			<!-- Its moment lasts from the player's first turn to the round's end, so that its room
			     stays as the turn goes on. -->
			<div class="tip">
				<Tip
					text={play.t('tip.clue')}
					when={spoke}
					done={wrote || sending || !mine}
					hold={8_000}
					take={() => takeTip(play.memory, 'clue', play)}
				/>
			</div>
			<!-- The field and whose turn it is in one place, each the other's while it's unseen, so
			     that it keeps the larger as the turn comes to the player and goes on. -->
			<div class="turns">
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
						open={mine}
						onsend={(text) => play.send('clue', impostorSubmitClue(view.round, view.turn, text))}
						onwrite={() => (wrote = true)}
					>
						{#if mine}{@render note()}{/if}
					</Composer>
				{/key}
				<div
					class={{ theirs: true, kept: mine }}
					aria-hidden={mine ? 'true' : undefined}
					inert={mine}
				>
					{@render theirs()}
				</div>
			</div>
		{:else}
			{@render theirs()}
		{/if}
	</div>
</div>

<!-- Whose turn it is, what the room said, and the host's skip. -->
{#snippet theirs()}
	<p class="turn">{play.t('clues.theirTurn', { name: play.nameOf(view.currentTurn) })}</p>
	{#if !mine}{@render note()}{/if}
	{#if hostSeated(screen)}
		<div class="skip">
			<GameButton
				look="secondary"
				disabled={!screen.live || mine}
				onclick={() => play.send('skip', impostorSkipTurn(view.round, view.turn))}
			>
				{play.t('clues.skip')}
			</GameButton>
		</div>
	{/if}
{/snippet}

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

	/* While the field sits over the phone's keyboard, the tip, which points at where it was, stays
	   out of the way, where the browser can tell. */
	.foot:has(:global(.composer[data-keyboard])) > .tip {
		display: none;
	}

	/* The field and whose turn it is, one over the other, from the place's top. */
	.turns {
		display: grid;
	}

	.turns > :global(*) {
		grid-area: 1 / 1;
		align-self: start;
		min-width: 0;
	}

	.theirs {
		display: flex;
		flex-direction: column;
	}

	/* Unseen, which no screen reader reads either. */
	.kept {
		visibility: hidden;
	}

	.turn {
		font: var(--ui-text-subheading);
		text-align: center;
	}

	.skip {
		margin-top: var(--ui-space-2);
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
</style>
