<script lang="ts">
	// The shape of the game choice while the room comes (GameChoice.svelte), laid out as it lays itself
	// out, its tiles in the same grid (ChoiceGrid.svelte): for the host, "Pick a game" with the host's
	// chip over the tiles; for everyone else, the card that says the host picks.
	import { Skeleton } from '@partydita/ui';
	import { tileOrder } from './choice';
	import ChoiceGrid from './ChoiceGrid.svelte';
	import type { ListedGame } from './registry';

	let {
		games,
		hosting,
	}: {
		/** The games launched from here, whose tiles it stands for. */
		games: readonly ListedGame[];
		/** Whether the player will host the room, as one who creates it does. */
		hosting: boolean;
	} = $props();
</script>

<div class="choice">
	{#if hosting}
		<div class="head">
			<Skeleton text="heading" width="45%" />
			<Skeleton
				width="calc(3.5 * var(--ui-size-chip))"
				height="var(--ui-size-chip)"
				radius="chip"
			/>
		</div>
	{:else}
		<div class="waiting">
			<Skeleton round width="40px" />
			<Skeleton text="subheading" width="60%" />
		</div>
	{/if}
	<ChoiceGrid items={tileOrder(games)} banner={(game) => game.entry.mode === true}>
		{#snippet tile()}
			<Skeleton surface height="100%" radius="tile" />
		{/snippet}
	</ChoiceGrid>
</div>

<style>
	/* As the choice is laid out: a column as wide as it, its head over the tiles. */
	.choice {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
		box-sizing: border-box;
		width: 100%;
		max-width: 820px;
		padding-bottom: var(--ui-space-5);
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
	}

	.waiting {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	@media (max-height: 500px) {
		.choice {
			gap: var(--ui-space-3);
		}
	}
</style>
