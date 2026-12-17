<script lang="ts">
	// Who delivered in the turn, never what: the row of their faces with how many of how many, and
	// once more than half of the persons here are done, that the clock speeds up, which the header's
	// timer shows as it comes forward.
	import { DoneRow } from '@partydita/game-kit';
	import type { DoodleTurnView } from '@partydita/protocol';
	import { hurries } from '../hurry';
	import type { Play } from '../play';

	let { view, play }: { view: DoodleTurnView; play: Play } = $props();

	const hurry = $derived(hurries(view.players, view.delivered, play.seatOf));
</script>

<div class="progress">
	<DoneRow
		players={view.players}
		done={view.delivered}
		seatOf={play.seatOf}
		words={(count) => play.t('turn.progress', count)}
	/>
	<p class={{ hurry: true, unseen: !hurry }} role="status">{hurry ? play.t('turn.hurry') : ''}</p>
</div>

<style>
	.progress {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-1);
		font: var(--ui-text-small);
	}

	.hurry {
		margin: 0;
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-primary);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		text-align: center;
	}

	.unseen {
		display: none;
	}
</style>
