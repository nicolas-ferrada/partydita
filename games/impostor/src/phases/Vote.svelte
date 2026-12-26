<script lang="ts">
	// The vote, secret, for who the impostor is, and the runoff among the tied, as the production
	// client's: a big choice for each player the player may vote for, in the room's order, with their
	// clues under the name, the player's pick ringed with a check. A tap votes, and drops its sound,
	// at once, until the room says otherwise: a change it refused, or that got no answer, shows the
	// vote it holds, as a newer private view does. Another tap changes it until the phase closes.
	// How many have voted shows, never for whom. The first time, a tip over the choices says whom to
	// vote for, never in the audience. Someone in the audience votes for its seat as a player does,
	// among every seated player, their tap staying theirs, since no private view says it, and kept on
	// their device, which brings it back after a reload. The count is of the players at the table
	// alone, never the audience's seat.
	// On a phone, more than four choices are two to a row, so that a full table shows at once.
	// On a computer, the choices are a grid of cards, three to a row, each marking whether that
	// player has voted, never for whom.
	import {
		Choice,
		namesList,
		shownChoice,
		takeTip,
		Tip,
		watchingLineOf,
		type ChoiceTap,
	} from '@partydita/game-kit';
	import { impostorCastVote, type ImpostorPhaseViews } from '@partydita/protocol';
	import { untrack, type Snippet } from 'svelte';
	import type { AskNote } from '../asks';
	import { audienceBallotOf, ballotOf } from '../ballot';
	import type { Play } from '../play';
	import { crowded } from '../rows';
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
	// The ballot as the device keeps the audience's vote on it, or null for a member of the room.
	const kept = $derived(audienceBallotOf(screen));

	/** The vote the device kept on this ballot, as the player's tap, as after a reload. */
	const keptTap = (): ChoiceTap<string> | null => {
		const choice = kept === null ? null : play.kept.of(kept);
		return typeof choice === 'string' && choices.includes(choice)
			? { choice, question: ballot, heard }
			: null;
	};

	// Raw, so that the private view it holds stays the one that came, to tell a newer one by.
	let tapped = $state.raw<ChoiceTap<string> | null>(untrack(keptTap));
	const picked = $derived(
		shownChoice(tapped, {
			question: ballot,
			heard,
			failed: said?.ask === 'vote',
			server: screen.myVote !== null && choices.includes(screen.myVote) ? screen.myVote : null,
			audience: screen.inAudience,
		}),
	);

	// The device keeps what shows as the audience's vote, and nothing where nothing does.
	$effect(() => {
		if (kept !== null) play.kept.keep(kept, picked);
	});

	const voted = $derived(view.voted.filter((id) => view.players.includes(id)).length);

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
		take={() => takeTip(play.memory, 'vote', screen)}
	/>
	{#if screen.watching}
		<p class="watching">{watchingLineOf(screen, play.t('watching'), play.kit)}</p>
	{:else}
		<ul class={{ choices: true, paired: crowded(choices.length) }}>
			{#each choices as id (id)}
				<li>
					<Choice
						seat={play.seatOf(id)}
						name={play.nameOf(id)}
						detail={cluesLine(view, id, play.t('noClue'))}
						done={view.voted.includes(id) ? play.t('vote.voted') : ''}
						picked={picked === id}
						disabled={!screen.live}
						onpick={() => vote(id)}
					/>
				</li>
			{/each}
		</ul>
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
		font: var(--ui-text-subheading);
	}

	.muted {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.center {
		text-align: center;
	}

	.watching {
		margin-top: var(--ui-space-3);
	}

	.choices {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		margin: var(--ui-space-3) 0 var(--ui-space-2);
		padding: 0;
		list-style: none;
	}

	.count {
		margin-top: var(--ui-space-2);
	}

	:global(html:not([data-layout='computer'])) .paired {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-2);
	}

	/* On a computer, a card each, three to a row, as tall as one another. */
	:global(html[data-layout='computer']) .choices {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	/* On a phone turned sideways, three to a row, so that a full table shows with little scrolling. */
	:global(html[data-sideways]) .choices {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-2);
	}
</style>
