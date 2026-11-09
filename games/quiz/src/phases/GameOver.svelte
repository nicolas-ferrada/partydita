<script lang="ts">
	// The game's end, as the production client's: everyone at the table with their place and points,
	// ranked by the server's totals.
	import { ScoreRow, standingsIn, type PointsFormat } from '@partydita/game-kit';
	import type { QuizPhaseViews } from '@partydita/protocol';
	import type { Play } from '../play';

	let {
		view,
		play,
		points,
	}: { view: QuizPhaseViews['game_over']; play: Play; points: PointsFormat } = $props();

	const standings = $derived(standingsIn(view));
</script>

<div class="rows">
	{#each standings as { id, place, total } (id)}
		<ScoreRow {place} seat={play.seatOf(id)} name={play.labelOf(id)} points={points(total)} />
	{/each}
</div>

<style>
	.rows {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
</style>
