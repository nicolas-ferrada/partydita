<script lang="ts">
	// Everyone's points under a hand once every hand turned, as the production client's, on a card:
	// "Points", then everyone at the table ranked, sliding from where they stood before the hand while
	// their points count up to the server's totals, with what the hand gave those it scored for. Equal
	// totals go by more hands won, as the game's end ranks them. Every number is the server's.
	import { pointsOf, RankedList, ScoreRow, totalsBefore } from '@partydita/game-kit';
	import type { TwentyOnePhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';
	import { handPointsOf } from '../points';
	import { rankingOf } from '../ranked';
	import { seatResultOf } from '../result';

	let { play, view }: { play: Play; view: TwentyOnePhaseViews['result'] } = $props();

	const ids = $derived(rankingOf(view).order ?? view.players);
	const before = $derived(totalsBefore(view.players, view, { points: handPointsOf(view) }));
</script>

<div class="points">
	<p class="title">{play.kit('kit.scores')}</p>
	<RankedList {ids} {before} after={view.scores} rowHeight={36}>
		{#snippet row(id, points)}
			{@const gained = seatResultOf(view, id)?.points ?? 0}
			<ScoreRow
				seat={play.seatOf(id)}
				{id}
				name={play.labelOf(id, { away: false })}
				gained={gained > 0 ? play.kit('kit.gained', { points: gained }) : ''}
				points={pointsOf(play.kit, points)}
			/>
		{/snippet}
	</RankedList>
</div>

<style>
	/* On a card, as every ranked list: the points won read there, as they don't on the sky's foot. */
	.points {
		margin-top: var(--ui-space-3);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	.title {
		margin: 0 0 var(--ui-space-1);
		font: var(--ui-text-subheading);
	}
</style>
