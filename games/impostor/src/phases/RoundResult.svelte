<script lang="ts">
	// The round's result, as the server tells it: what happened, the word, now public, who the
	// impostor was, the caught impostor's wrong pick, and the scoreboard, everyone's totals with the
	// round's points beside them, which rises into place as it's drawn, once the round's moment gives
	// the screen back. The host moves on to the next round, or to the podium after the last; everyone
	// else waits for it.
	import { Button, Scoreboard } from '@partydita/game-kit';
	import { impostorNextRound, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { OUTCOME_TEXTS } from '../moment';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		board = true,
		sending,
		note,
	}: {
		view: ImpostorPhaseViews['round_result'];
		screen: Screen;
		play: Play;
		/** Whether the scoreboard shows: not while the round's moment plays over the screen. */
		board?: boolean;
		/** "Next round" is on its way. */
		sending: boolean;
		note: Snippet;
	} = $props();

	const REASONS = {
		impostor_left: 'round.impostorLeft',
		not_enough_players: 'round.notEnough',
	} as const;

	const result = $derived(view.result);
	const last = $derived(view.round >= view.totalRounds);
	// A round cut short already says it gave no points.
	const noPoints = $derived(
		result.outcome !== 'aborted' && Object.keys(result.points).length === 0,
	);
</script>

<div class="phase">
	<div class="headline" role="status">
		<p class="big">{play.t(OUTCOME_TEXTS[result.outcome])}</p>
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
	{#if noPoints}
		<p class="none">{play.t('round.noPoints')}</p>
	{/if}
	{#if board}
		<Scoreboard
			t={play.kit}
			totals={view.scores}
			points={result.points}
			seats={play.seats}
			you={play.you}
		/>
	{/if}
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

	.none {
		text-align: center;
		opacity: 0.85;
	}

	.go {
		display: flex;
	}

	.wait {
		text-align: center;
		opacity: 0.85;
	}
</style>
