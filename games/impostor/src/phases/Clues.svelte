<script lang="ts">
	// The clues, one turn each, in the round's order: whose turn it is, the player's field on their
	// own, their card to look at again, and everyone's clues as they come, missed ones marked. The
	// host may skip the turn on now, asked first.
	import {
		impostorSkipTurn,
		impostorSubmitClue,
		type ImpostorPhaseViews,
	} from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import Card from '../parts/Card.svelte';
	import Composer from '../parts/Composer.svelte';
	import Confirm from '../parts/Confirm.svelte';
	import Turns from '../parts/Turns.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		note,
	}: {
		view: ImpostorPhaseViews['clues'];
		screen: Screen;
		play: Play;
		/** The player's clue is on its way. */
		sending: boolean;
		/** What the room said of the player's last action. */
		note: Snippet;
	} = $props();

	const mine = $derived(!screen.watching && view.currentTurn === screen.you);
</script>

<div class="phase">
	{#if mine}
		{#key `${view.round}:${view.turn}`}
			<Composer
				round={view.round}
				turn={view.turn}
				step={screen.step}
				deadline={screen.deadline}
				live={screen.live}
				{sending}
				{play}
				onsend={(text) => play.send('clue', impostorSubmitClue(view.round, view.turn, text))}
			>
				{@render note()}
			</Composer>
		{/key}
	{:else}
		<p class="turn">
			{play.t('clues.theirTurn', { name: play.nameOf(view.currentTurn) })}
		</p>
		{@render note()}
	{/if}
	{#if !screen.watching}
		<Card card={screen.card} hideWord={view.options.hideWord} {play} small />
	{/if}
	<Turns {view} now={view.turn} {play} />
	{#if screen.hosting}
		<Confirm
			label={play.t('clues.skip')}
			question={play.t('clues.skipAsk', { name: play.nameOf(view.currentTurn) })}
			confirm={play.t('clues.skip')}
			cancel={play.t('ask.cancel')}
			disabled={!screen.live}
			claimBack={play.claimBack}
			onconfirm={() => play.send('skip', impostorSkipTurn(view.round, view.turn))}
		/>
	{/if}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.turn {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
		margin: 0;
		font-size: 1.125rem;
		font-weight: 700;
	}
</style>
