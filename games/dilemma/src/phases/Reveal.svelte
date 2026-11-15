<script lang="ts">
	// The reveal, as the production client lays it out in the place it fills, under the header that
	// asks the question: the two halves, taking the height, each with its share in big numbers over
	// how many picked it and its words, and the faces of who at the table picked it, the audience's
	// seat as its crowd, ringed so that one in the half's color still shows, then how many more;
	// compact, the share before the words and no faces. The side more picked pops and the other is
	// washed out, neither on a tie, and the player's pick is ringed. Then, for everyone, the
	// audience's vote, by its side's words, once the room says it; the player's line, on a chip in
	// success and beating where they scored; and what comes next, unless the place is tight, where the
	// audience's line and the player's share one row, so that the halves keep their height. One who
	// watches has no line and nothing ringed. Someone in the audience sees their own vote ringed, as
	// their screen kept it, never the seat's, and a line with no points. Every number is the view's.
	// On a computer, the table's row under the header holds everyone's points, with what the dilemma
	// gave each.
	import { AudienceLine, Face, Pop, TableRow } from '@partydita/game-kit';
	import type { DilemmaPhaseViews } from '@partydita/protocol';
	import { DILEMMA } from '../lobby/options';
	import { halfLabel } from '../duel';
	import type { DuelLayout } from '../layout';
	import Duel from '../parts/Duel.svelte';
	import Option from '../parts/Option.svelte';
	import type { Play } from '../play';
	import { revealOf, sayLine, votesOf, type Member } from '../reveal';
	import { revealTable } from '../table';

	let {
		view,
		play,
		watching,
		member,
		layout,
	}: {
		view: DilemmaPhaseViews['reveal'];
		play: Play;
		/** The player has no seat this dilemma. */
		watching: boolean;
		/** Someone in the audience, by the vote their screen kept, or undefined for anyone else. */
		member?: Member | undefined;
		layout: DuelLayout;
	} = $props();

	const revealed = $derived(revealOf(view, play.you, watching, member));
	const yours = $derived(play.t('choose.yourPick'));
	const table = $derived(revealTable(view, { seatOf: play.seatOf, you: play.you }));
</script>

{#snippet line()}
	{#if revealed.line}
		<p
			class={{ line: true, gained: revealed.gained, low: layout.low, tight: layout.tight }}
			role="status"
		>
			{sayLine(play.t, revealed.line)}
		</p>
	{/if}
{/snippet}

<div class="phase">
	<!-- With no words and nobody marked, a phone shows nothing of it. -->
	<div class="table">
		<TableRow kit={play.kit} chips={table.chips} points={(count) => play.t('points', { count })} />
	</div>
	<Duel sideBySide={layout.sideBySide} or={play.t('or')}>
		{#snippet half(place, compact)}
			{@const side = revealed.sides[place]}
			{@const text = view.dilemma.options[place]}
			{@const votes = votesOf(play.t, side.count)}
			{#snippet lead(compact: boolean)}
				<span class={{ share: true, wide: layout.sideBySide, compact }}>
					{play.t('reveal.share', { share: side.share })}
				</span>
				{#if !compact}
					<span class="votes">{votes}</span>
				{/if}
			{/snippet}
			{#snippet after()}
				{#if side.faces.length > 0}
					<span class="faces">
						{#each side.faces as id (id)}
							<span class="ring"><Face seat={play.seatOf(id)} {id} size={26} /></span>
						{/each}
						{#if side.more > 0}
							<span class="more">{play.kit('kit.andMore', { count: side.more })}</span>
						{/if}
					</span>
				{/if}
			{/snippet}
			{#snippet option()}
				<Option
					side={place}
					{text}
					look={side.mine ? 'mine' : 'open'}
					washed={side.smaller}
					{compact}
					sideBySide={layout.sideBySide}
					label={halfLabel(play.kit, place, text, ...(side.mine ? [yours] : []), votes)}
					{yours}
					{lead}
					{after}
				/>
			{/snippet}
			{#if side.bigger}
				<Pop trigger={view.index} to={1.03} fill>{@render option()}</Pop>
			{:else}
				{@render option()}
			{/if}
		{/snippet}
	</Duel>
	<div class={{ after: true, tight: layout.tight }}>
		<AudienceLine
			kit={play.kit}
			game={DILEMMA}
			voteKey={String(view.index)}
			option={(side) => (side === 0 || side === 1 ? view.dilemma.options[side] : '')}
		/>
		{#if revealed.gained}
			<Pop trigger={view.index} to={1.2}>{@render line()}</Pop>
		{:else}
			{@render line()}
		{/if}
		{#if !layout.tight}
			<p class="next">{play.t(revealed.last ? 'reveal.results' : 'reveal.next')}</p>
		{/if}
	</div>
</div>

<style>
	/* The phase's whole height, which the halves take what's left of. */
	.phase {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}

	.table {
		flex: none;
	}

	/* On a computer, the table's row under the header, as while the dilemma was picked. */
	:global(html[data-layout='computer']) .table {
		margin-bottom: var(--ui-space-2);
	}

	p {
		margin: 0;
		text-align: center;
	}

	/* The share, big, bigger side by side; compact, as big as the words: the production client's
	   sizes, over the type scale's. */
	.share {
		display: block;
		font-size: 60px;
		font-weight: 700;
		line-height: 1;
	}

	.share.wide {
		font-size: 80px;
	}

	.share.compact {
		font-size: 30px;
	}

	.votes {
		display: block;
		margin-bottom: var(--ui-space-2);
		font: var(--ui-text-subheading);
	}

	.faces {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		margin-top: var(--ui-space-3);
	}

	/* Ringed in the theme's words, so that a face in the half's own color still shows. */
	.ring {
		display: inline-flex;
		border: 2px solid var(--ui-text);
		border-radius: 50%;
	}

	.more {
		margin-left: var(--ui-space-1);
		font: var(--ui-text-chip);
	}

	/* Under the halves, what they leave: right under the ring's room, or in one row where the place
	   is tight. */
	.after {
		flex: none;
		margin-top: var(--ui-space-1);
		text-align: center;
	}

	/* Tight, the audience's line and the player's in one row, 16 px apart, wrapping if they must. */
	.after.tight {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		column-gap: var(--ui-space-4);
		margin-top: 0;
	}

	/* The player's line, in the theme's words, the production client's sizes, which a low and a tight
	   place make smaller. */
	.line {
		font-size: 22px;
		font-weight: 700;
		line-height: 1.27;
	}

	.line.low {
		font-size: 18px;
	}

	.line.tight {
		font-size: 16px;
	}

	/* What they scored, on a chip in success with ink words, which read wherever the sky's foot puts
	   it, as success's words don't under a bubble there. */
	.gained {
		display: inline-block;
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-success);
		color: var(--ui-ink);
	}

	/* What's next, low on the sky, in the theme's words rather than its quieter ones. */
	.next {
		font: var(--ui-text-small);
	}
</style>
