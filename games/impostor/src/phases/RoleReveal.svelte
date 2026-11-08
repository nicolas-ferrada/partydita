<script lang="ts">
	// The round starts: each seated player sees their card, the word or that they're the impostor,
	// and says they've seen it with "Got it". Who has seen theirs shows, never what it says. One who
	// watches sees the round start.
	import { Button } from '@partydita/game-kit';
	import { impostorAckRole, type ImpostorPhaseViews } from '@partydita/protocol';
	import Card from '../parts/Card.svelte';
	import Seat from '../parts/Seat.svelte';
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

<div class="phase">
	{#if screen.watching}
		<p class="lead">{play.t('reveal.watching')}</p>
	{:else}
		<Card card={screen.card} hideWord={view.options.hideWord} {play} />
		{#if seen}
			<p class="lead" role="status">{play.t('reveal.seen')}</p>
		{:else}
			<div class="go">
				<Button
					big
					disabled={!screen.live || screen.card.kind === 'none' || waiting}
					onclick={() => play.send('ack', impostorAckRole(view.round))}
				>
					{play.t('reveal.gotIt')}
				</Button>
			</div>
		{/if}
	{/if}
	<p class="count">
		{play.t('reveal.count', { seen: view.acks.length, total: view.players.length })}
	</p>
	<ul class="seen">
		{#each view.players as id (id)}
			<li class={{ done: view.acks.includes(id) }}>
				<Seat {id} {play} size={24} />
				{#if view.acks.includes(id)}
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
				{/if}
			</li>
		{/each}
	</ul>
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 14px;
	}

	p {
		margin: 0;
		text-align: center;
	}

	.lead {
		font-size: 1.0625rem;
	}

	.go {
		display: flex;
		width: 100%;
		max-width: 340px;
	}

	.count {
		font-size: 0.875rem;
		opacity: 0.8;
	}

	.seen {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 6px 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: 4px;
		opacity: 0.6;
	}

	li.done {
		opacity: 1;
	}

	svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: #06d6a0;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
