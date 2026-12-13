<script lang="ts">
	// The round's result, as the production client tells it: how it went, the word, now public, and
	// who the impostor was; under them, for everyone, the word the audience guessed and its share of
	// the audience's votes, where the view gives it; then everyone ranked by their points on a card,
	// the audience's seat with its crowd, sliding from how they stood before the round to how they
	// stand now while the points count up, each with their clues and what they gained. The ranking
	// and the impostor's beat wait for the round's moment to give the screen back. Whoever leads the
	// room's flow and plays, its host, or in a public room anyone seated in it, moves on to the next
	// round; as a round of a match, which plays just the one, to the match's results. On a computer,
	// the word and that press sit at the left, the ranking beside them.
	import {
		AudienceLine,
		Face,
		GameButton,
		leadSeated,
		Panel,
		Pop,
		pointsOf,
		rankedOf,
		RankedList,
		ScoreRow,
	} from '@partydita/game-kit';
	import {
		impostorGuessKey,
		impostorNextRound,
		type ImpostorPhaseViews,
	} from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import { IMPOSTOR } from '../lobby/options';
	import { outcomeText } from '../moment';
	import type { Play } from '../play';
	import { RANKING } from '../ranked';
	import type { Screen } from '../screen';
	import { cluesLine } from '../words';

	let {
		view,
		screen,
		play,
		board = true,
		asRound = false,
		sending,
		note,
	}: {
		view: ImpostorPhaseViews['round_result'];
		screen: Screen;
		play: Play;
		/** Whether the ranking shows: not while the round's moment plays over the screen. */
		board?: boolean;
		/** Whether the game plays as a round of a match, which the press that moves on ends. */
		asRound?: boolean;
		/** The press that moves on is on its way. */
		sending: boolean;
		note: Snippet;
	} = $props();

	const result = $derived(view.result);
	const ids = $derived(rankedOf(view, RANKING));
	const before = $derived(
		Object.fromEntries(ids.map((id) => [id, (view.scores[id] ?? 0) - (result.points[id] ?? 0)])),
	);
</script>

<div class="phase">
	<p class="outcome" role="status">{outcomeText(play.t, result)}</p>
	<div class="reveal">
		<Panel>
			<div class="word">
				<span class="muted">{play.t('round.wordWas')}</span>
				<span class="secret">{result.word}</span>
				<Pop trigger={board} to={1.2}>
					<span class="impostor">
						<Face seat={play.seatOf(result.impostorId)} size={32} />
						<span class="name">
							{play.t('round.impostorWas', { name: play.nameOf(result.impostorId) })}
						</span>
					</span>
				</Pop>
			</div>
		</Panel>
		{#if result.audienceGuess !== undefined}
			{@const word = result.audienceGuess}
			<AudienceLine
				kit={play.kit}
				game={IMPOSTOR}
				voteKey={impostorGuessKey(view.round)}
				option={() => word}
			/>
		{/if}
	</div>
	{#if board}
		<div class="board">
			<div class="lines">
				<RankedList {ids} {before} after={view.scores}>
					{#snippet row(id, points)}
						{@const gained = result.points[id] ?? 0}
						<div class="line">
							<ScoreRow
								seat={play.seatOf(id)}
								{id}
								name={play.labelOf(id)}
								detail={cluesLine(view, id, play.t('noClue'))}
								gained={gained > 0 ? play.kit('kit.gained', { points: gained }) : ''}
								points={pointsOf(play.kit, points)}
							/>
						</div>
					{/snippet}
				</RankedList>
			</div>
		</div>
	{/if}
	{#if leadSeated(screen)}
		<div class="next">
			<GameButton
				disabled={!screen.live || sending}
				onclick={() => play.send('next', impostorNextRound(view.round))}
			>
				{play.t(asRound ? 'round.results' : 'round.next')}
			</GameButton>
		</div>
	{/if}
	<div class="said">{@render note()}</div>
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
	}

	p {
		margin: 0;
	}

	.outcome {
		font: var(--ui-text-heading);
		text-align: center;
	}

	.reveal {
		margin: var(--ui-space-3) 0;
	}

	.word {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-1);
		text-align: center;
	}

	.muted {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* The board's own size for the word, bigger than the type scale's title. */
	.secret {
		margin-bottom: var(--ui-space-1);
		color: var(--kit-yellow);
		font-size: 40px;
		font-weight: 700;
		line-height: 1.1;
		overflow-wrap: anywhere;
	}

	.impostor {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.name {
		display: -webkit-box;
		overflow: hidden;
		font: var(--ui-text-subheading);
		text-align: start;
		-webkit-box-orient: vertical;
		-webkit-line-clamp: 2;
		line-clamp: 2;
	}

	/* Everyone ranked on a card, where every word reads at 4.5:1 whatever the sky behind, each row
	   apart from the next by a line: a line over each, the first one's out of sight over the card's
	   top, whichever row moves there. */
	.board {
		overflow: hidden;
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
	}

	.lines {
		margin-top: calc(-1 * var(--ui-size-divider));
	}

	.line {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: center;
		border-top: var(--ui-size-divider) solid var(--ui-raised);
	}

	.next {
		margin-top: var(--ui-space-4);
	}

	/* On a computer, two columns under how it went: the word, the press that moves on and what the
	   room said of it at the left, and the ranking at the right, from the same height. */
	:global(html[data-layout='computer']) .phase {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-template-rows: auto auto auto auto 1fr;
		grid-template-areas:
			'outcome outcome'
			'reveal board'
			'next board'
			'said board'
			'. board';
		align-items: start;
		column-gap: var(--ui-space-4);
	}

	:global(html[data-layout='computer']) .outcome {
		grid-area: outcome;
	}

	:global(html[data-layout='computer']) .reveal {
		grid-area: reveal;
		margin-bottom: 0;
	}

	:global(html[data-layout='computer']) .board {
		grid-area: board;
		margin-top: var(--ui-space-3);
	}

	:global(html[data-layout='computer']) .next {
		grid-area: next;
	}

	:global(html[data-layout='computer']) .said {
		grid-area: said;
	}
</style>
