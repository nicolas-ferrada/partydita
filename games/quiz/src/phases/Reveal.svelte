<script lang="ts">
	// A question's reveal, as the production client's: the question's words, smaller than while it's
	// asked; its options in the player's own order, the right one beating, ringed in success, and the
	// player's wrong one shaking, ringed in danger, the rest faded, each with the faces of who at the
	// table picked it, the audience's seat as its crowd; under them, for everyone, the audience's
	// vote, by its option's words, as the production client's, once the room says it; how the player
	// did, with the points the server gave them, right in the mint of success and wrong in the words
	// danger reads in; everyone at the table ranked on a card, sliding from where they stood before the
	// question while the points count up, with what it gave each, above nothing; and what comes next,
	// with the question's report for those with a seat. Someone in the audience sees their own vote as
	// theirs, as their screen kept it, never the seat's, with no points, since the seat's aren't
	// theirs, and has no report, which the room takes only from a seat. It moves on at its deadline:
	// nobody says they're ready.
	// On a computer, the table's row under the header holds everyone at the table by their points,
	// with what the question gave each, in place of the ranking's card; the question is as big as
	// while it was asked, over its options two by two, as tall as while they were open, in the
	// option's own type, which leaves room in each for the faces of who picked it.
	import {
		AnswerTile,
		AudienceLine,
		Pop,
		RankedList,
		ScoreRow,
		Shake,
		TableRow,
		totalsBefore,
	} from '@partydita/game-kit';
	import type { QuizPhaseViews } from '@partydita/protocol';
	import { QUIZ } from '../lobby/options';
	import Report from '../parts/Report.svelte';
	import type { Play } from '../play';
	import type { Reporting } from '../report';
	import { outcomeOf, revealedOptions } from '../reveal';
	import type { Screen } from '../screen';
	import { revealTable } from '../table';

	let {
		view,
		screen,
		play,
		reporting,
	}: {
		view: QuizPhaseViews['reveal'];
		screen: Screen;
		play: Play;
		reporting: Reporting;
	} = $props();

	const member = $derived(screen.inAudience ? { voted: play.votedOn(view.index) } : undefined);
	const options = $derived(revealedOptions(view, screen.you, member));
	const outcome = $derived(outcomeOf(view, screen.you, member));
	// An option by its words, the same on every screen, whatever place each player's order gives it.
	const wordsOf = (option: number): string => view.question.options[option] ?? '';
	const before = $derived(totalsBefore(view.players, view, view.result));
	const last = $derived(view.index + 1 >= view.total);
	const table = $derived(revealTable(view, { seatOf: play.seatOf, you: screen.you }));

	/** Each row's height on the card, in CSS pixels, which the lines between them follow. */
	const ROW = 40;
</script>

<div class="phase">
	<!-- With no words and nobody marked, a phone shows nothing of it. -->
	<div class="table">
		<TableRow kit={play.kit} chips={table.chips} points={(count) => play.t('points', { count })} />
	</div>
	<p class="text">{view.question.text}</p>
	<div class="options">
		{#each options as { place, option, look, pickers } (place)}
			{#snippet tile()}
				<AnswerTile
					kit={play.kit}
					{place}
					text={view.question.options[option] ?? ''}
					{look}
					pickers={pickers.map((id) => ({ id, seat: play.seatOf(id) }))}
				/>
			{/snippet}
			{#if look === 'right'}
				<Pop trigger={view.index} to={1.05}>{@render tile()}</Pop>
			{:else}
				<Shake trigger={look === 'wrong' ? view.index : null}>{@render tile()}</Shake>
			{/if}
		{/each}
	</div>
	<AudienceLine kit={play.kit} game={QUIZ} voteKey={String(view.index)} option={wordsOf} />
	{#if !screen.watching}
		<div class="outcome">
			{#if outcome.kind === 'right'}
				<Pop trigger={view.index} to={1.25}>
					<p class="said right" role="status">
						{outcome.points === null
							? play.t('reveal.rightVote')
							: play.t('reveal.right', { points: outcome.points })}
					</p>
				</Pop>
			{:else}
				<p class={['said', outcome.kind]} role="status">
					{play.t(outcome.kind === 'wrong' ? 'reveal.wrong' : 'reveal.none')}
				</p>
			{/if}
		</div>
	{/if}
	<div class="ranked" style:--row="{ROW}px">
		<RankedList ids={view.players} {before} after={view.scores} rowHeight={ROW}>
			{#snippet row(id, points)}
				{@const gained = view.result.points[id] ?? 0}
				<ScoreRow
					seat={play.seatOf(id)}
					{id}
					name={play.labelOf(id, { away: false })}
					gained={gained > 0 ? play.kit('kit.gained', { points: gained }) : ''}
					points={play.t('points', { count: points })}
				/>
			{/snippet}
		</RankedList>
	</div>
	<div class="next">
		<Report {play} {reporting} index={view.index} seated={!screen.watching && !screen.inAudience}>
			<p class="line">{play.t(last ? 'reveal.last' : 'reveal.next')}</p>
		</Report>
		{#if reporting.taken.includes(view.index)}
			<p class="line thanks">{play.t('report.thanks')}</p>
		{/if}
	</div>
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
	}

	p {
		margin: 0;
	}

	.text {
		font: var(--ui-text-subheading);
		overflow-wrap: anywhere;
	}

	.options {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin: var(--ui-space-3) 0 var(--ui-space-2);
	}

	.outcome {
		margin-top: var(--ui-space-2);
	}

	/* Large, so that 3:1 is its least at the sky's foot under a bubble. */
	.said {
		font: var(--ui-text-heading);
		text-align: center;
	}

	.right {
		color: var(--ui-success);
	}

	.wrong {
		color: var(--ui-danger-words);
	}

	/* A group of rows on a card, where the points won read at 4.5:1 whatever the sky behind, a line
	   between each place and the next, as the rows slide past them. */
	.ranked {
		margin-top: var(--ui-space-3);
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background:
			repeating-linear-gradient(
					transparent 0 calc(var(--row) - var(--ui-size-divider)),
					var(--ui-raised) 0 var(--row)
				)
				0 0 / 100% calc(100% - var(--row)) no-repeat content-box,
			var(--ui-surface);
	}

	.next {
		margin-top: var(--ui-space-2);
	}

	/* At the sky's foot, where under a bubble the quieter words come short of 4.5:1: in the theme's
	   words. */
	.line {
		font: var(--ui-text-small);
	}

	.thanks {
		text-align: end;
	}

	/* On a computer, the table's row under the header, which holds the ranking, and the question as
	   big as while it was asked, over its options two by two, as tall as while they were open: their
	   words keep the option's type, which leaves a narrow screen's tile room for the faces of who
	   picked it and its mark, rather than cutting a word. */
	:global(html[data-layout='computer']) .phase {
		--large: calc(2 * var(--ui-size-option));
	}

	:global(html[data-layout='computer']) .table {
		margin-bottom: var(--ui-space-4);
	}

	:global(html[data-layout='computer']) .text {
		font: var(--ui-text-title);
		text-align: center;
	}

	:global(html[data-layout='computer']) .options {
		--ui-size-option: var(--large);
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-2) var(--ui-space-4);
		margin: var(--ui-space-4) 0 var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .ranked {
		display: none;
	}

	/* On a phone turned sideways, whose height is short, the options two by two too. */
	:global(html[data-sideways]) .options {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		margin-top: var(--ui-space-2);
	}
</style>
