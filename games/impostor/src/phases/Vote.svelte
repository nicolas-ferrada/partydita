<script lang="ts">
	// The vote, secret, for who the impostor is, and the runoff among the tied, as the production
	// client's: a big choice for each player the player may vote for, in the room's order, with their
	// clues under the name, the player's pick in pink with a check. A tap votes, and drops its sound,
	// at once, until the room says otherwise: a change it refused, or that got no answer, shows the
	// vote it holds, as a newer private view does. Another tap changes it until the phase closes.
	// How many have voted shows, never for whom. The first time, a tip over the choices says whom to
	// vote for. On a stream page, which has no private view, no choice shows as theirs: once the room
	// says they voted, which everyone sees, "Voted" says so beside "Hidden on stream", as the
	// production client covers Dilemma's pick. Someone in the audience votes for its seat as a player
	// does, among every seated player, their tap staying theirs, since no private view says it. The
	// count is of the players at the table alone, never the audience's seat.
	import {
		Choice,
		HiddenOnStream,
		Icon,
		ICONS,
		namesList,
		shownChoice,
		takeTip,
		Tip,
		type ChoiceTap,
	} from '@partydita/game-kit';
	import { impostorCastVote, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { AskNote } from '../asks';
	import { ballotOf } from '../ballot';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { cluesLine } from '../words';

	let {
		view,
		screen,
		play,
		said,
		heard,
		note,
	}: {
		view: ImpostorPhaseViews['vote'];
		screen: Screen;
		play: Play;
		/** What the room said of the player's last action that didn't go through. */
		said: AskNote | undefined;
		/** The player's private view as it came, to tell a newer one. */
		heard: unknown;
		note: Snippet;
	} = $props();

	const choices = $derived(ballotOf(view, screen.you));
	const ballot = $derived(`${view.round}:${view.runoff}`);
	// Raw, so that the private view it holds stays the one that came, to tell a newer one by.
	let tapped = $state.raw<ChoiceTap<string> | null>(null);
	const picked = $derived(
		shownChoice(tapped, {
			question: ballot,
			heard,
			failed: said?.ask === 'vote',
			server: screen.myVote !== null && choices.includes(screen.myVote) ? screen.myVote : null,
			audience: screen.inAudience,
		}),
	);

	const voted = $derived(view.voted.filter((id) => view.players.includes(id)).length);

	const votedOnStream = $derived(
		screen.onStream && !screen.watching && view.voted.includes(screen.you),
	);

	const vote = (id: string): void => {
		play.sound.play('vote');
		tapped = { choice: id, question: ballot, heard };
		play.send('vote', impostorCastVote(view.round, id));
	};
</script>

<div class="phase">
	<h3 class="title">{play.t('vote.title')}</h3>
	{#if view.runoff}
		<p class="muted">
			{play.t('vote.runoff', {
				names: namesList(
					view.candidates.map((id) => play.nameOf(id)),
					play.t('and'),
				),
			})}
		</p>
	{/if}
	<Tip
		text={play.t('tip.vote')}
		when={!screen.watching}
		done={picked !== null}
		hold={7_000}
		take={() => takeTip(play.memory, 'vote')}
	/>
	{#if screen.watching}
		<p class="watching">{play.t('watching')}</p>
	{:else}
		<ul class="choices">
			{#each choices as id (id)}
				<li>
					<Choice
						seat={play.seatOf(id)}
						name={play.nameOf(id)}
						detail={cluesLine(view, id, play.t('noClue'))}
						picked={picked === id}
						disabled={!screen.live}
						onpick={() => vote(id)}
					/>
				</li>
			{/each}
		</ul>
		{#if votedOnStream}
			<p class="voted" role="status">
				<Icon icon={ICONS.checkCircle} size={18} />
				<span>{play.t('vote.voted')}</span>
				<span class="cover"><HiddenOnStream kit={play.kit} compact /></span>
			</p>
		{/if}
	{/if}
	{@render note()}
	<p class="muted center count">
		{play.t('vote.count', { voted, total: view.players.length })}
	</p>
	{#if !screen.watching}
		<p class="muted center">{play.t('vote.changeable')}</p>
	{/if}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
	}

	p,
	h3 {
		margin: 0;
	}

	.title {
		font-size: 18px;
		font-weight: 800;
	}

	.muted {
		color: rgb(255 255 255 / 70%);
	}

	.center {
		text-align: center;
	}

	.watching {
		margin-top: 10px;
	}

	.choices {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 10px 0 8px;
		padding: 0;
		list-style: none;
	}

	.count {
		margin-top: 6px;
	}

	/* The check, "Voted", and 10 px after it, "Hidden on stream", centered, wrapping on a narrow
	   column. */
	.voted {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 4px 6px;
		font-weight: 700;
	}

	.cover {
		display: flex;
		margin-left: 4px;
	}
</style>
