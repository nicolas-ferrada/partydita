<script lang="ts">
	// The round's result, as the server tells it: what happened, the word, now public, who the
	// impostor was, the caught impostor's wrong pick, and the round's points. The host moves on to
	// the next round, or to the podium after the last; everyone else waits for it.
	import { Button } from '@partydita/game-kit';
	import { impostorNextRound, type ImpostorPhaseViews } from '@partydita/protocol';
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
		view: ImpostorPhaseViews['round_result'];
		screen: Screen;
		play: Play;
		/** "Next round" is on its way. */
		sending: boolean;
		note: Snippet;
	} = $props();

	const OUTCOMES = {
		escaped: 'round.escaped',
		caught_guessed: 'round.caughtGuessed',
		caught: 'round.caught',
		aborted: 'round.aborted',
	} as const;

	const REASONS = {
		impostor_left: 'round.impostorLeft',
		not_enough_players: 'round.notEnough',
	} as const;

	const result = $derived(view.result);
	const last = $derived(view.round >= view.totalRounds);
	// Only those who scored, most first, in the order the totals would list them.
	const scored = $derived(standingsOf(result.points, view.players));
</script>

<div class="phase">
	<div class="headline" role="status">
		<p class="big">{play.t(OUTCOMES[result.outcome])}</p>
		{#if result.reason}
			<p>{play.t(REASONS[result.reason])}</p>
		{/if}
	</div>
	<div class="reveal">
		<p class="label">{play.t('round.wordWas')}</p>
		<p class="word">{result.word}</p>
		<p class="label">{play.t('round.impostorWas', { name: play.nameOf(result.impostorId) })}</p>
		{#if result.guess !== undefined}
			<p>{play.t('round.guess', { name: play.nameOf(result.impostorId), guess: result.guess })}</p>
		{/if}
	</div>
	<section>
		<h2>{play.t('round.points')}</h2>
		{#if scored.length === 0}
			<p>{play.t('round.noPoints')}</p>
		{:else}
			<ul>
				{#each scored as row (row.id)}
					<li>
						<Seat id={row.id} {play} />
						<span class="points">{play.t('round.plus', { points: row.total })}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
	{#if screen.hosting}
		<div class="go">
			<Button
				big
				disabled={!screen.live || sending}
				onclick={() => play.send('next', impostorNextRound(view.round))}
			>
				{play.t(last ? 'round.toPodium' : 'round.next')}
			</Button>
		</div>
	{:else}
		<p class="wait">{play.t(last ? 'round.waitPodium' : 'round.waitNext')}</p>
	{/if}
	{@render note()}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}

	p {
		margin: 0;
	}

	.headline,
	.reveal {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		text-align: center;
	}

	.big {
		font-size: 1.375rem;
		font-weight: 800;
	}

	.reveal {
		padding: 16px;
		border-radius: 18px;
		background: #fff6dc;
		color: #1d1440;
	}

	.label {
		font-size: 0.9375rem;
		font-weight: 600;
		opacity: 0.8;
	}

	.word {
		font-size: 2rem;
		font-weight: 800;
		overflow-wrap: anywhere;
	}

	section {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	h2 {
		margin: 0;
		font-size: 0.875rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		opacity: 0.75;
		text-transform: uppercase;
	}

	ul {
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
		justify-content: space-between;
		gap: 12px;
		min-height: 40px;
		padding: 4px 12px;
		border-radius: 12px;
		background: rgb(255 255 255 / 7%);
	}

	.points {
		flex: none;
		font-weight: 800;
		color: #06d6a0;
	}

	.go {
		display: flex;
	}

	.wait {
		text-align: center;
		opacity: 0.85;
	}
</style>
