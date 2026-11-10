<script lang="ts">
	// A question's reveal, as the production client's: the question's words, smaller than while it's
	// asked; its options in the player's own order, the right one beating in mint and the player's
	// wrong one shaking in coral, the rest aside, each with the faces of who at the table picked it,
	// the audience's seat as its crowd; under them, for everyone, the audience's vote, by the letter
	// its option shows here, once the room says it; how the player did, with the points the server
	// gave them; everyone at the table ranked, sliding from where they stood before the question while
	// the points count up, with what it gave each, above nothing; and what comes next, with the
	// question's report for those with a seat. Someone in the audience sees their own vote as theirs,
	// as their screen kept it, never the seat's, with no points, since the seat's aren't theirs, and
	// has no report, which the room takes only from a seat. It moves on at its deadline: nobody says
	// they're ready.
	import {
		AnswerTile,
		AudienceLine,
		Panel,
		Pop,
		RankedList,
		ScoreRow,
		Shake,
		TILE_LETTERS,
		totalsBefore,
	} from '@partydita/game-kit';
	import type { QuizPhaseViews } from '@partydita/protocol';
	import { QUIZ } from '../lobby/options';
	import Report from '../parts/Report.svelte';
	import type { Play } from '../play';
	import type { Reporting } from '../report';
	import { outcomeOf, revealedOptions } from '../reveal';
	import type { Screen } from '../screen';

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
	// An option by the letter of its place on this screen, as its tile shows it.
	const letterOf = (option: number): string => {
		const place = options.find((shown) => shown.option === option)?.place;
		return place === undefined ? '' : (TILE_LETTERS[place] ?? '');
	};
	const before = $derived(totalsBefore(view.players, view, view.result));
	const last = $derived(view.index + 1 >= view.total);
</script>

<div class="phase">
	<Panel>
		<p class="text">{view.question.text}</p>
	</Panel>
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
	<AudienceLine kit={play.kit} game={QUIZ} voteKey={String(view.index)} option={letterOf} />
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
	<div class="ranked">
		<RankedList ids={view.players} {before} after={view.scores} rowHeight={36}>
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
			<p class="muted">{play.t(last ? 'reveal.last' : 'reveal.next')}</p>
		</Report>
		{#if reporting.taken.includes(view.index)}
			<p class="muted thanks">{play.t('report.thanks')}</p>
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
		font-size: 18px;
		font-weight: 800;
		line-height: 1.25;
		text-align: center;
	}

	.options {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin: 10px 0 8px;
	}

	.outcome {
		margin-top: 6px;
	}

	.said {
		font-size: 22px;
		font-weight: 900;
		line-height: 1.27;
		text-align: center;
	}

	.right {
		color: var(--kit-mint);
	}

	.wrong {
		color: var(--kit-coral);
	}

	.ranked {
		margin-top: 10px;
	}

	.next {
		margin-top: 8px;
	}

	.muted {
		color: rgb(255 255 255 / 70%);
	}

	.thanks {
		text-align: end;
	}
</style>
