<script lang="ts">
	// The round's clues, lap by lap, in turn order: each player's clue as they gave it, a missed one
	// and why, and during the clues whose turn it is and who comes after.
	import type { ClueMiss, ImpostorView } from '@partydita/protocol';
	import type { Play } from '../play';
	import { clueTurns } from '../turns';
	import Seat from './Seat.svelte';

	let {
		view,
		now,
		play,
	}: {
		view: ImpostorView;
		/** The turn on now, during the clues, or null. */
		now: number | null;
		play: Play;
	} = $props();

	const MISSED = {
		timeout: 'clues.missedTimeout',
		host: 'clues.missedHost',
		away: 'clues.missedAway',
	} as const satisfies Record<ClueMiss, string>;

	const id = $props.id();
	const laps = $derived(clueTurns(view, now));
</script>

{#if laps.length > 0}
	<section class="turns" aria-labelledby="{id}-title">
		<h2 id="{id}-title">{play.t('clues.title')}</h2>
		{#each laps as lap, i (i)}
			{#if view.laps > 1}
				<h3>{play.t('clues.lap', { lap: lap[0]?.lap ?? i + 1, laps: view.laps })}</h3>
			{/if}
			<ol>
				{#each lap as turn (turn.turn)}
					<li class={turn.state}>
						<Seat id={turn.by} {play} size={24} />
						{#if turn.state === 'given'}
							<span class="clue">{turn.text}</span>
						{:else if turn.state === 'missed'}
							<span class="aside">{turn.why ? play.t(MISSED[turn.why]) : ''}</span>
						{:else if turn.state === 'now'}
							<span class="aside">{play.t('clues.writing')}</span>
						{:else}
							<span class="aside">{play.t('clues.later')}</span>
						{/if}
					</li>
				{/each}
			</ol>
		{/each}
	</section>
{/if}

<style>
	.turns {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	h2,
	h3 {
		margin: 0;
		font-size: 0.875rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		opacity: 0.75;
		text-transform: uppercase;
	}

	h3 {
		margin-top: 6px;
		letter-spacing: normal;
		text-transform: none;
	}

	ol {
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

	li.now {
		outline: 2px solid #ffd166;
		outline-offset: -2px;
	}

	li.later {
		opacity: 0.55;
	}

	.clue {
		font-size: 1.0625rem;
		font-weight: 700;
		text-align: end;
		overflow-wrap: anywhere;
	}

	.aside {
		flex: none;
		font-size: 0.875rem;
		font-style: italic;
		opacity: 0.75;
	}
</style>
