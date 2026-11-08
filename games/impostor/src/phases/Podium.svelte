<script lang="ts">
	// The podium: the winners as the server names them, the scoreboard with everyone's totals as it
	// counted them and its winners marked, and why the game ended when it ended early. The host
	// finishes it, and the room goes back to the table's lobby; everyone else waits for it.
	import { Button, Scoreboard } from '@partydita/game-kit';
	import { impostorFinish, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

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

	const winner = $derived(view.winners.length === 1 ? view.winners[0] : undefined);
</script>

<div class="phase">
	<h2>{play.t('podium.title')}</h2>
	{#if view.winners.length > 0}
		<p class="headline" role="status">
			{winner === undefined
				? play.t('podium.tie', { names: view.winners.map((id) => play.nameOf(id)).join(', ') })
				: play.t('podium.winner', { name: play.nameOf(winner) })}
		</p>
	{/if}
	{#if view.endReason === 'not_enough_players'}
		<p class="aside">{play.t('podium.notEnough')}</p>
	{/if}
	<Scoreboard
		t={play.kit}
		totals={view.scores}
		seats={play.seats}
		you={play.you}
		winners={view.winners}
	/>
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

	.go {
		display: flex;
	}
</style>
