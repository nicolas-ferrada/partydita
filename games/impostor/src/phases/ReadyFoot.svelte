<script lang="ts">
	// The discussion's foot, fixed under what scrolls: "Ready to vote", which says how many are, and for
	// the host who plays, the vote opened at once, beside it on a phone, so that both take one row of
	// its height, or under it on a computer. What the room said of the player's action shows over them.
	// Neither one who watches nor the audience's seat says it's ready.
	import { GameButton, hostSeated } from '@partydita/game-kit';
	import {
		impostorReadyToVote,
		impostorStartVote,
		type ImpostorPhaseViews,
	} from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		waiting,
		note,
	}: {
		view: ImpostorPhaseViews['discussion'];
		screen: Screen;
		play: Play;
		/** "Ready to vote" is on its way. */
		waiting: boolean;
		note: Snippet;
	} = $props();

	const ready = $derived(view.ready.includes(screen.you));
	const idle = $derived(screen.watching || screen.detective);
</script>

<div class="foot">
	{@render note()}
	<div class="buttons">
		{#if !idle}
			<div class="ready">
				<GameButton
					disabled={ready || !screen.live || waiting}
					onclick={() => play.send('ready', impostorReadyToVote(view.round))}
				>
					{play.t('discussion.ready', { ready: view.ready.length, total: view.players.length })}
				</GameButton>
			</div>
		{/if}
		{#if hostSeated(screen)}
			<div class="now">
				<GameButton
					look="secondary"
					disabled={!screen.live}
					onclick={() => play.send('startVote', impostorStartVote(view.round))}
				>
					{play.t('discussion.voteNow')}
				</GameButton>
			</div>
		{/if}
	</div>
</div>

<style>
	.foot {
		padding: var(--ui-space-2) var(--ui-space-4) var(--ui-space-3);
	}

	.buttons {
		display: flex;
		gap: var(--ui-space-2);
	}

	.ready {
		flex: 2;
		min-width: 0;
	}

	.now {
		flex: 1;
		min-width: 0;
	}

	:global(html[data-layout='computer']) .foot {
		padding: var(--ui-space-2) var(--ui-space-7) var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .buttons {
		flex-direction: column;
	}
</style>
