<script lang="ts">
	// The scores at hand while a round plays, under the phase, where the phase doesn't show them
	// itself: a button opens the scoreboard in place, everyone's totals as the server counts them,
	// and closes it again. Under the phase rather than in the bar over it, which a phone's width
	// would take from the round's category.
	import { Button, Scoreboard } from '@partydita/game-kit';
	import type { ImpostorView } from '@partydita/protocol';
	import type { Play } from '../play';

	let { view, play }: { view: ImpostorView; play: Play } = $props();

	const id = $props.id();
	let open = $state(false);
</script>

<section class="scores">
	<Button quiet expanded={open} controls="{id}-board" onclick={() => (open = !open)}>
		{play.kit(open ? 'scoreboard.hide' : 'scoreboard.show')}
	</Button>
	<div id="{id}-board" class="board" hidden={!open}>
		{#if open}
			<Scoreboard t={play.kit} totals={view.scores} seats={play.seats} you={play.you} />
		{/if}
	</div>
</section>

<style>
	.scores {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		margin-top: 8px;
		padding-top: 16px;
		border-top: 1px solid rgb(255 255 255 / 15%);
	}

	.board {
		align-self: stretch;
	}
</style>
