<script lang="ts">
	// The shape of the Daily Trivia's start while it comes (DailyScreen.svelte), laid out as it is, in
	// the same boxes, so that the start comes in where it stood: on a phone, the day's calendar in its
	// disc over "How many can you get?", what it is and the day's questions under them, the streak,
	// and "Play" at the foot; on a computer, the first two over "Play" at the start, and beside them
	// the day's questions on a card, over the streak.
	import { Skeleton } from '@partydita/ui';

	let {
		streak = false,
	}: {
		/** The start shows a streak, as today's status says where it's known. */
		streak?: boolean;
	} = $props();
</script>

<div class="view">
	<div class="push"></div>
	<div class="lead">
		<div class="headline">
			<span class="today"><Skeleton round width="calc(2 * var(--ui-size-round))" /></span>
			<Skeleton text="title" width="11em" />
		</div>
		<div class="side">
			<div class="day">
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
			{#if streak}
				<Skeleton width="9em" height="var(--ui-size-chip)" radius="chip" />
			{/if}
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

	.headline,
	.side,
	.day {
		display: contents;
	}

	.push {
		flex: 1 0 0;
	}

	.lead,
	.intro {
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.lead {
		gap: var(--ui-space-3);
	}

	.today {
		margin-bottom: var(--ui-space-1);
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

	/* Its parts go each to its own column. */
	:global([data-layout='computer']) .lead {
		display: contents;
	}

	:global([data-layout='computer']) .headline,
	:global([data-layout='computer']) .side,
	:global([data-layout='computer']) .day {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--ui-space-3);
	}

	:global([data-layout='computer']) .headline {
		grid-area: lead;
		align-self: end;
	}

	:global([data-layout='computer']) .side {
		grid-area: side;
		align-self: center;
	}

	/* The day's questions on their card. */
	:global([data-layout='computer']) .day {
		align-self: stretch;
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
	}

	:global([data-layout='computer']) .intro {
		align-items: flex-start;
	}

	:global([data-layout='computer']) .go {
		grid-area: go;
		align-self: start;
		width: var(--ui-size-aside);
		max-width: 100%;
	}
</style>
