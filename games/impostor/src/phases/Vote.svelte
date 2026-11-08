<script lang="ts">
	// The vote, secret, for who the impostor is, and the runoff among the tied: the player's vote
	// shows as theirs, and changes on another tap until the phase closes. Who has voted shows, never
	// for whom. The impostor votes too.
	import { impostorCastVote, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { ballotOf } from '../ballot';
	import { lineUp } from '../lineUp';
	import Card from '../parts/Card.svelte';
	import Pick from '../parts/Pick.svelte';
	import Seat from '../parts/Seat.svelte';
	import Turns from '../parts/Turns.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		atTable,
		sending,
		note,
	}: {
		view: ImpostorPhaseViews['vote'];
		screen: Screen;
		play: Play;
		/** Who the strip shows at the table, from left to right, while it shows. */
		atTable: readonly string[];
		/** A vote is on its way. */
		sending: boolean;
		note: Snippet;
	} = $props();

	const choices = $derived(lineUp(ballotOf(view, screen.you), atTable));
	// The private view's vote can be the first ballot's for a moment, as a runoff opens.
	const mine = $derived(
		screen.myVote !== null && choices.includes(screen.myVote) ? screen.myVote : null,
	);
	// The one tapped last, while its vote is on its way.
	let tapped = $state<string | null>(null);
	const voted = $derived(view.voted.filter((id) => view.players.includes(id)));

	const vote = (id: string): void => {
		play.sound.play('vote');
		tapped = id;
		play.send('vote', impostorCastVote(view.round, id));
	};
</script>

<div class="phase">
	<h2>{play.t(view.runoff ? 'vote.runoffTitle' : 'vote.title')}</h2>
	<p class="hint">{play.t(screen.watching ? 'vote.watching' : 'vote.hint')}</p>
	<ul class="players">
		{#each choices as id (id)}
			<li>
				<Pick
					{id}
					{play}
					pressed={mine === id}
					sending={sending && tapped === id}
					onpick={screen.watching ? undefined : () => vote(id)}
					disabled={!screen.live}
				>
					{#if mine === id}
						<span class="yours">{play.t('vote.yours')}</span>
					{/if}
				</Pick>
			</li>
		{/each}
	</ul>
	{@render note()}
	<p class="count">{play.t('vote.count', { voted: voted.length, total: view.players.length })}</p>
	<ul class="voted">
		{#each view.players as id (id)}
			<li class={{ done: voted.includes(id) }}>
				<Seat {id} {play} size={24} />
				{#if voted.includes(id)}
					<span class="tag">{play.t('vote.voted')}</span>
				{/if}
			</li>
		{/each}
	</ul>
	{#if !screen.watching}
		<Card card={screen.card} hideWord={view.options.hideWord} {play} small />
	{/if}
	<Turns {view} now={null} {play} />
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	h2 {
		margin: 0;
		font-size: 1.25rem;
	}

	p {
		margin: 0;
	}

	.hint,
	.count {
		font-size: 0.9375rem;
		opacity: 0.85;
	}

	.players {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.yours {
		font-size: 0.8125rem;
		font-weight: 700;
		color: #ffd166;
	}

	.voted {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.voted li {
		display: flex;
		align-items: center;
		gap: 6px;
		opacity: 0.6;
	}

	.voted li.done {
		opacity: 1;
	}

	.tag {
		font-size: 0.8125rem;
		color: #06d6a0;
	}
</style>
