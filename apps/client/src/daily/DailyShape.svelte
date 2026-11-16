<script lang="ts">
	// The shape of the Daily Trivia's start while it comes (DailyScreen.svelte), laid out as it is: on
	// a phone, the day's calendar in its disc over "How many can you get?", what it is and the day's
	// questions under them, and "Play" at the foot; on a computer, the first two over "Play" at the
	// start, and the rest on a card beside them.
	import { Skeleton } from '@partydita/ui';
</script>

<div class="view">
	<div class="push"></div>
	<div class="lead">
		<Skeleton round width="calc(2 * var(--ui-size-round))" />
		<Skeleton text="title" width="11em" />
	</div>
	<div class="side">
		<div class="intro">
			<Skeleton text="body" width="9em" />
			<Skeleton text="body" width="10em" />
		</div>
		<div class="grid">
			{#each [1, 2, 3, 4, 5] as question (question)}
				<Skeleton width="44px" height="44px" radius="field" />
			{/each}
		</div>
	</div>
	<div class="push"></div>
	<div class="go">
		<Skeleton height="var(--ui-size-control)" radius="button" />
	</div>
</div>

<style>
	.view {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.push {
		flex: 1 0 0;
	}

	.lead,
	.side {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.intro {
		display: flex;
		flex-direction: column;
		align-items: inherit;
	}

	.grid {
		display: flex;
		gap: 8px;
	}

	:global([data-layout='computer']) .view {
		display: grid;
		flex: none;
		grid-template-columns: minmax(0, 1fr) var(--ui-size-aside);
		grid-template-areas:
			'lead side'
			'go side';
		align-content: center;
		gap: var(--ui-space-5) var(--ui-space-7);
		margin: auto 0;
	}

	:global([data-layout='computer']) .push {
		display: none;
	}

	:global([data-layout='computer']) .lead {
		grid-area: lead;
		align-self: end;
		align-items: flex-start;
	}

	/* The day's questions on their card. */
	:global([data-layout='computer']) .side {
		grid-area: side;
		align-self: center;
		align-items: flex-start;
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	:global([data-layout='computer']) .go {
		grid-area: go;
		align-self: start;
		width: var(--ui-size-aside);
		max-width: 100%;
	}
</style>
