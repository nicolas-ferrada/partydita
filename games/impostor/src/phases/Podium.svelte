<script lang="ts">
	// The podium: the winners as the server names them, everyone's totals as it counted them, and
	// why the game ended when it ended early. The host finishes it, and the room goes back to the
	// table's lobby; everyone else waits for it.
	import { Button } from '@partydita/game-kit';
	import { impostorFinish, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import Seat from '../parts/Seat.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { standingsOf } from '../standings';

	let {
		view,
		screen,
		play,
		sending,
		note,
	}: {
		view: ImpostorPhaseViews['game_over'];
		screen: Screen;
		play: Play;
		/** "Finish" is on its way. */
		sending: boolean;
		note: Snippet;
	} = $props();

	const standings = $derived(standingsOf(view.scores, view.players));
	const winner = $derived(view.winners.length === 1 ? view.winners[0] : undefined);
</script>

<div class="phase">
	<h2>{play.t('podium.title')}</h2>
	{#if view.winners.length > 0}
		<p class="headline" role="status">
			{winner === undefined
				? play.t('podium.tie')
				: play.t('podium.winner', { name: play.nameOf(winner) })}
		</p>
	{/if}
	{#if view.endReason === 'not_enough_players'}
		<p class="aside">{play.t('podium.notEnough')}</p>
	{/if}
	<ol class="standings">
		{#each standings as row (row.id)}
			<li class={{ top: view.winners.includes(row.id) }}>
				<span class="place">{row.place}</span>
				<Seat id={row.id} {play} />
				<span class="points">{play.t('podium.points', { points: row.total })}</span>
			</li>
		{/each}
	</ol>
	{#if screen.hosting}
		<div class="go">
			<Button
				big
				disabled={!screen.live || sending}
				onclick={() => play.send('finish', impostorFinish(view.round))}
			>
				{play.t('podium.finish')}
			</Button>
		</div>
	{:else}
		<p class="aside">{play.t('podium.wait')}</p>
	{/if}
	{@render note()}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	h2 {
		margin: 0;
		font-size: 1.5rem;
		text-align: center;
	}

	p {
		margin: 0;
		text-align: center;
	}

	.headline {
		font-size: 1.375rem;
		font-weight: 800;
		color: #ffd166;
	}

	.aside {
		opacity: 0.85;
	}

	.standings {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 44px;
		padding: 4px 12px;
		border-radius: 12px;
		background: rgb(255 255 255 / 7%);
	}

	li.top {
		outline: 2px solid #ffd166;
		outline-offset: -2px;
	}

	.place {
		flex: none;
		width: 1.5em;
		font-weight: 800;
		text-align: center;
	}

	.points {
		flex: none;
		margin-inline-start: auto;
		font-weight: 700;
	}

	.go {
		display: flex;
	}
</style>
