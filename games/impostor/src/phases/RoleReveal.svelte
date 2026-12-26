<script lang="ts">
	// The round starts, as the production client deals it: each seated player's card flips in, their
	// word or that they're the impostor, and "Got it", which stays, dimmed, once they've said it, over
	// how many are ready, never what anyone's card says; in streamer mode, a line in the card's place
	// that it's in the secret card. One who watches is told they'll play the next round, as a round
	// of a match only that they watch, and someone in the audience, whose seat has no card, that it
	// gives no clue and only votes.
	import { AudienceWait, GameButton, Panel, watchingLineOf } from '@partydita/game-kit';
	import { impostorAckRole, type ImpostorPhaseViews } from '@partydita/protocol';
	import OwnCard from '../parts/OwnCard.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		waiting,
	}: {
		view: ImpostorPhaseViews['role_reveal'];
		screen: Screen;
		play: Play;
		/** "Got it" is on its way. */
		waiting: boolean;
	} = $props();

	const seen = $derived(view.acks.includes(screen.you));
</script>

<div class={{ phase: true, dealt: !screen.watching && !screen.detective }}>
	{#if screen.watching}
		<Panel><p class="watching">{watchingLineOf(screen, play.t('watching'), play.kit)}</p></Panel>
	{:else if screen.detective}
		<AudienceWait text={play.t('audience.detective')} />
	{:else}
		<div class="card">
			<OwnCard
				card={screen.card}
				hideWord={view.options.hideWord}
				{play}
				streamerMode={screen.streamerMode}
				big
			/>
		</div>
		<GameButton
			disabled={seen || !screen.live || screen.card.kind === 'none' || waiting}
			onclick={() => play.send('ack', impostorAckRole(view.round))}
		>
			{play.t('reveal.gotIt')}
		</GameButton>
		<p class="count">
			{play.t('reveal.ready', { ready: view.acks.length, total: view.players.length })}
		</p>
	{/if}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	p {
		margin: 0;
	}

	.watching {
		font: var(--ui-text-label);
		text-align: center;
	}

	.card {
		width: 100%;
		margin: var(--ui-space-1) 0 var(--ui-space-4);
	}

	.count {
		margin-top: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* On a phone turned sideways, whose height is short, "Got it" and how many are ready at the
	   card's right. */
	:global(html[data-sideways]) .dealt {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		grid-template-rows: 1fr 1fr;
		column-gap: var(--ui-space-4);
		align-items: end;
	}

	:global(html[data-sideways]) .dealt > .card {
		grid-area: 1 / 1 / -1;
		align-self: center;
		margin-bottom: 0;
	}

	:global(html[data-sideways]) .dealt > .count {
		align-self: start;
		justify-self: center;
	}
</style>
