<script lang="ts">
	// The shape of a game's screen while its module comes, as game-kit lays every game out, in a
	// column as wide as a game's: its header, the round's chip beside the game's words, a line under
	// them and the chips of its numbers; then its phase, a card over its main action and a line. Or
	// a game's lobby's: who plays, on a card, the game's options on another, and Start, which a phone
	// keeps at its foot. Each game draws its own in its place, coming in as its phases do.
	import { COLUMN_WIDTH } from '@partydita/game-kit/column';
	import { Skeleton } from '@partydita/ui';

	let {
		lobby = false,
	}: {
		/** A game's lobby's shape, rather than a game's screen's. */
		lobby?: boolean;
	} = $props();

	const chip = 'var(--ui-size-chip)';
</script>

<div class={{ frame: true, lobby }} style:--column="{COLUMN_WIDTH}px">
	{#if lobby}
		<div class="card">
			<Skeleton text="subheading" width="35%" />
			{#each [1, 2, 3] as player (player)}
				<div class="row">
					<Skeleton round width="32px" />
					<Skeleton text="option" width="30%" />
					<Skeleton width="calc(1.6 * {chip})" height={chip} radius="chip" />
				</div>
			{/each}
		</div>
		<div class="card">
			<Skeleton text="body" width="80%" />
			<Skeleton text="label" width="20%" />
			<Skeleton height="var(--ui-size-control)" radius="segmented" />
		</div>
		<div class="foot">
			<Skeleton height="var(--ui-size-control)" radius="button" />
		</div>
	{:else}
		<div class="header">
			<div class="row">
				<Skeleton text="heading" width="40%" />
				<Skeleton width="calc(4 * {chip})" height={chip} radius="chip" />
			</div>
			<Skeleton text="small" width="45%" />
			<div class="row">
				<Skeleton width="calc(3.5 * {chip})" height={chip} radius="chip" />
				<Skeleton round width="var(--ui-size-round)" />
			</div>
		</div>
		<div class="phase">
			<Skeleton surface height="150px" radius="card" />
			<Skeleton height="var(--ui-size-control)" radius="button" />
			<Skeleton text="small" width="20%" />
		</div>
	{/if}
</div>

<style>
	/* The place's height, its parts a step apart. */
	.frame {
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-5);
		width: 100%;
		max-width: calc(var(--column) + 2 * var(--ui-space-4));
		margin: 0 auto;
		padding: var(--ui-space-3) var(--ui-space-4) var(--ui-space-5);
	}

	/* A lobby's place has its own sides already. */
	.lobby {
		gap: var(--ui-space-4);
		max-width: var(--column);
		padding: 0;
	}

	.header,
	.phase,
	.card {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	.phase {
		align-items: center;
		gap: var(--ui-space-4);
	}

	.card {
		gap: var(--ui-space-4);
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-3);
	}

	.card .row {
		justify-content: flex-start;
	}

	/* Start at the foot, where a thumb is. */
	.foot {
		margin-top: auto;
	}

	/* On a computer, the phase in the middle of the place's height under the header, and a lobby
	   together there, its Start right under its options. */
	:global(html[data-layout='computer']) .phase {
		margin-block: auto;
	}

	:global(html[data-layout='computer']) .lobby {
		flex: none;
		margin-block: auto;
	}

	:global(html[data-layout='computer']) .foot {
		margin-top: 0;
	}
</style>
