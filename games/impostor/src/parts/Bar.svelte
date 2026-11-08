<script lang="ts">
	// The line over every phase: the round, the round's category, which everyone knows, and the
	// phase's countdown.
	import type { ImpostorView } from '@partydita/protocol';
	import type { Play } from '../play';
	import Countdown from './Countdown.svelte';

	let {
		view,
		deadline,
		play,
	}: {
		view: ImpostorView;
		deadline: number | null;
		play: Play;
	} = $props();
</script>

<div class="bar">
	<span class="round">{play.t('bar.round', { round: view.round, total: view.totalRounds })}</span>
	<span class="category">
		<span aria-hidden="true">{view.category.emoji}</span>
		{view.category.name}
	</span>
	<Countdown
		{deadline}
		clock={play.clock}
		label={(seconds) => play.t('bar.secondsLeft', { seconds })}
	/>
</div>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 12px;
		font-size: 0.9375rem;
	}

	.round {
		font-weight: 700;
	}

	.category {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		opacity: 0.85;
	}
</style>
