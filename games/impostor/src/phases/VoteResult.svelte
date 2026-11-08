<script lang="ts">
	// The vote's result, as the server closed it: who was voted most and whether they were the
	// impostor, or a tie, or no votes; how many votes each got, and who voted for whom.
	import type { ImpostorPhaseViews } from '@partydita/protocol';
	import { tallyOf } from '../ballot';
	import Seat from '../parts/Seat.svelte';
	import type { Play } from '../play';

	let {
		view,
		play,
	}: {
		view: ImpostorPhaseViews['vote_result'];
		play: Play;
	} = $props();

	const reveal = $derived(view.reveal);
	const tally = $derived(tallyOf(reveal, view.players));
	const votes = $derived(Object.entries(reveal.votes));
	const accused = $derived(reveal.accusedId);
</script>

<div class="phase">
	<div class="headline" role="status">
		{#if accused !== null}
			<p class="big">{play.t('result.accused', { name: play.nameOf(accused) })}</p>
			{#if reveal.accusedIsImpostor === true}
				<p class="verdict caught">{play.t('result.impostor', { name: play.nameOf(accused) })}</p>
			{:else if reveal.accusedIsImpostor === false}
				<p class="verdict">{play.t('result.innocent', { name: play.nameOf(accused) })}</p>
			{/if}
		{:else if reveal.tiedIds.length > 0}
			<p class="big">
				{play.t('result.tie', {
					names: reveal.tiedIds.map((id) => play.nameOf(id)).join(', '),
				})}
			</p>
		{:else}
			<p class="big">{play.t('result.noVotes')}</p>
		{/if}
	</div>
	{#if tally.length > 0}
		<section>
			<h2>{play.t('result.title')}</h2>
			<ul class="tally">
				{#each tally as row (row.id)}
					<li class={{ accused: row.id === accused }}>
						<Seat id={row.id} {play} />
						<span class="votes">{play.t('result.votes', { votes: row.votes })}</span>
					</li>
				{/each}
			</ul>
			<ul class="ballots">
				{#each votes as [voter, target] (voter)}
					<li>
						{play.t('result.votedFor', {
							voter: play.nameOf(voter),
							target: play.nameOf(target),
						})}
					</li>
				{/each}
			</ul>
		</section>
	{/if}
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

	.headline {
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

	.verdict {
		font-size: 1.125rem;
		font-weight: 700;
	}

	.caught {
		color: #ff5d73;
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

	.tally li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 40px;
		padding: 4px 12px;
		border-radius: 12px;
		background: rgb(255 255 255 / 7%);
	}

	.tally li.accused {
		outline: 2px solid #ff5d73;
		outline-offset: -2px;
	}

	.votes {
		flex: none;
		font-weight: 700;
	}

	.ballots li {
		font-size: 0.875rem;
		opacity: 0.8;
	}
</style>
