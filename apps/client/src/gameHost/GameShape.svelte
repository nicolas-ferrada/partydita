<script lang="ts">
	// The shape of a game's screen while its module comes, laid out as game-kit lays every game out,
	// so that the game comes in where its shape stood rather than jumping from it: a column as wide as
	// a game's, the page's where it gives a game more room, with a phone's paddings or a computer's;
	// its header: the round's chip beside the game's words, a line under them and the chips of its
	// numbers; then its phase, a card over its main action and a line. Or a game's lobby's, as
	// game-kit's lobby lays it out: on a phone, who plays on a card, the game's options on another,
	// and Start, which a phone keeps at its foot; on a computer, under the row of who plays, the
	// game's picture and its line at the left, its options on their card at the right, and Start
	// under them at the bottom right. Each game draws its own in its place, coming in as its phases do.
	import { COLUMN_WIDTH } from '@partydita/game-kit/column';
	import { Skeleton } from '@partydita/ui';

	let {
		lobby = false,
		members = 4,
	}: {
		/** A game's lobby's shape, rather than a game's screen's. */
		lobby?: boolean;
		/** How many are in the room, whom a lobby lists. */
		members?: number;
	} = $props();

	const listed = $derived(Array.from({ length: members }, (_, index) => index));

	const chip = 'var(--ui-size-chip)';
</script>

<div class={{ frame: true, lobby }} style:--column="var(--kit-column, {COLUMN_WIDTH}px)">
	{#if lobby}
		<div class="card players">
			<Skeleton text="subheading" width="35%" />
			{#each listed as member (member)}
				<div class="row">
					<Skeleton round width="32px" />
					<Skeleton text="option" width="30%" />
					<Skeleton width="calc(1.6 * {chip})" height={chip} radius="chip" />
				</div>
			{/each}
		</div>
		<div class="chips">
			{#each listed as member (member)}
				<Skeleton width="calc(3.5 * {chip})" height="var(--ui-size-control-small)" radius="chip" />
			{/each}
		</div>
		<div class="hero">
			<div class="picture"><Skeleton surface height="100%" radius="card" /></div>
			<div class="line">
				<Skeleton text="body" width="90%" />
				<Skeleton text="body" width="60%" />
				<Skeleton width="40%" height={chip} radius="chip" />
			</div>
		</div>
		<div class="card options">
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
	/* The place's height, its parts a step apart, with a game's frame's paddings, a phone's or a
	   computer's, within the width of a game's column. */
	.frame {
		--pad-top: var(--ui-space-4);
		--pad-side: var(--ui-space-4);
		--pad-foot: var(--ui-space-5);
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-5);
		width: 100%;
		max-width: var(--column);
		margin: 0 auto;
		padding: var(--pad-top) var(--pad-side) var(--pad-foot);
	}

	:global(html[data-layout='computer']) .frame {
		--pad-top: var(--ui-space-6);
		--pad-side: var(--ui-space-7);
		--pad-foot: var(--ui-space-6);
	}

	/* A lobby's place has its own sides already. */
	.lobby {
		gap: var(--ui-space-4);
		padding: 0;
	}

	.header,
	.phase,
	.card,
	.hero,
	.line {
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

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}

	.picture {
		aspect-ratio: 1 / 1;
	}

	/* A computer's alone: on a phone, who plays is on its card, and the game has no picture. */
	.chips,
	.hero {
		display: none;
	}

	/* Start at the foot, where a thumb is. */
	.foot {
		margin-top: auto;
	}

	/* On a computer, the phase in the middle of the place's height under the header. */
	:global(html[data-layout='computer']) .phase {
		margin-block: auto;
	}

	/* On a computer, a lobby as game-kit lays one out, its pieces apart by the same margins: under
	   the row of who plays, the game's picture, its line and "How to play" in a column at the left, as
	   wide as one beside the main one and never more than about a third, and at the right its options,
	   as tall as the rest, with Start under them, at the bottom right, as wide as that same column.
	   Together in the middle of the place's height. */
	:global(html[data-layout='computer']) .lobby {
		display: grid;
		flex: none;
		grid-template-columns: min(var(--ui-size-aside), 35%) minmax(0, 1fr);
		grid-template-rows: auto minmax(0, 1fr) auto;
		grid-template-areas:
			'chips chips'
			'hero options'
			'hero foot';
		gap: 0 var(--ui-space-6);
		margin-block: auto;
		padding-bottom: var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .players {
		display: none;
	}

	:global(html[data-layout='computer']) .chips {
		display: flex;
		grid-area: chips;
		margin-bottom: var(--ui-space-4);
	}

	:global(html[data-layout='computer']) .hero {
		display: flex;
		grid-area: hero;
		gap: var(--ui-space-4);
	}

	:global(html[data-layout='computer']) .line {
		gap: var(--ui-space-3);
	}

	:global(html[data-layout='computer']) .options {
		grid-area: options;
	}

	:global(html[data-layout='computer']) .foot {
		grid-area: foot;
		width: min(100%, var(--ui-size-aside));
		margin: var(--ui-space-4) 0 0 auto;
	}
</style>
