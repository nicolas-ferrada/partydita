<script lang="ts">
	// A turn's "Listo": it delivers the work on screen, then reads "Change" while the turn lasts,
	// with a line that says it's in; once the time ran out, that it did. Dimmed while it may not go
	// (`mayDeliver`).
	import { GameButton } from '@partydita/game-kit';
	import type { Play } from '../play';

	let {
		play,
		isIn,
		ended,
		disabled,
		ondeliver,
	}: {
		play: Play;
		/** The room counts the player among who delivered. */
		isIn: boolean;
		/** The turn's time ran out on this screen. */
		ended: boolean;
		disabled: boolean;
		ondeliver: () => void;
	} = $props();
</script>

<div class="deliver">
	<GameButton {disabled} onclick={ondeliver}>
		{play.t(isIn ? 'turn.change' : 'turn.done')}
	</GameButton>
	<p class="said" role="status">
		{#if ended}
			{play.t('turn.over')}
		{:else if isIn}
			{play.t('turn.delivered')}
		{/if}
	</p>
</div>

<style>
	.deliver {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-1);
	}

	/* A line's room kept, so that nothing moves as it comes. */
	.said {
		min-height: 1.4em;
		margin: 0;
		color: var(--ui-text);
		font: var(--ui-text-small);
		text-align: center;
	}
</style>
