<script lang="ts">
	// The reveal, as the production client lays it out in the place it fills: the question, unless the
	// place is tight; the two halves under it, taking the rest of the height, each with its share in
	// big numbers over how many picked it and its words, and the faces of who at the table picked it,
	// ringed so that one in the half's color still shows, then how many more; compact, the share
	// before the words and no faces. The side more picked pops and the other is washed out, neither
	// on a tie, and the player's pick is ringed. Then the player's line, yellow and beating where they
	// scored, and what comes next, unless the place is tight, where the line alone stays. One who
	// watches has no line and nothing ringed. Every number is the view's.
	import { Face, Pop } from '@partydita/game-kit';
	import type { DilemmaPhaseViews } from '@partydita/protocol';
	import { halfLabel } from '../duel';
	import type { DuelLayout } from '../layout';
	import Duel from '../parts/Duel.svelte';
	import Option from '../parts/Option.svelte';
	import Question from '../parts/Question.svelte';
	import type { Play } from '../play';
	import { revealOf, sayLine, votesOf } from '../reveal';

	let {
		view,
		play,
		watching,
		layout,
	}: {
		view: DilemmaPhaseViews['reveal'];
		play: Play;
		/** The player has no seat this dilemma. */
		watching: boolean;
		layout: DuelLayout;
	} = $props();

	const revealed = $derived(revealOf(view, play.you, watching));
	const yours = $derived(play.t('choose.yourPick'));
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
	{#if !layout.tight}
		<Question text={play.t('question')} {layout} />
	{/if}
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
							<span class="ring"><Face seat={play.seatOf(id)} size={26} /></span>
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

	p {
		margin: 0;
		text-align: center;
	}

	/* The share, big and heavy, bigger side by side; compact, as big as the words. */
	.share {
		display: block;
		font-size: 60px;
		font-weight: 900;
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
		margin-bottom: 6px;
		font-size: 16px;
		font-weight: 700;
		line-height: 1.43;
	}

	.faces {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 4px;
		margin-top: 10px;
	}

	.ring {
		display: inline-flex;
		border: 2px solid #fff;
		border-radius: 50%;
	}

	.more {
		margin-left: 4px;
		font-weight: 800;
	}

	/* Under the halves, what they leave: 10 px apart, or right under them where the place is tight. */
	.after {
		flex: none;
		margin-top: 10px;
	}

	.after.tight {
		margin-top: 0;
	}

	.line {
		font-size: 22px;
		font-weight: 900;
		line-height: 1.27;
	}

	.line.low {
		font-size: 18px;
	}

	.line.tight {
		font-size: 16px;
	}

	.gained {
		color: var(--kit-yellow);
	}

	.next {
		color: rgb(255 255 255 / 70%);
	}
</style>
