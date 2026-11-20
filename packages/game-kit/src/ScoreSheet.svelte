<script lang="ts">
	// Everyone's points, from the score chip, at any moment of a game, as the production client's
	// sheet lists them: most first, each with their place, avatar, the audience's seat's crowd
	// included, name and total, as the server counted them, in a group of rows.
	import Face from './Face.svelte';
	import { pointsOf, type PointsFormat, type SheetRow } from './points';
	import Sheet from './Sheet.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		rows,
		claimBack,
		onclose,
		points = (count) => pointsOf(kit, count),
	}: {
		kit: KitTranslate;
		rows: readonly SheetRow[];
		claimBack: (onBack: () => void) => () => void;
		onclose: () => void;
		/** How the game words each total, where it does otherwise than game-kit. */
		points?: PointsFormat;
	} = $props();

	const id = $props.id();
</script>

<Sheet label={kit('kit.scores')} {claimBack} {onclose}>
	<h2 id="{id}-title" class="title">{kit('kit.scores')}</h2>
	<ol class="rows" aria-labelledby="{id}-title">
		{#each rows as row, i (row.id)}
			<li>
				<span class="place">{i + 1}</span>
				<Face seat={row.seat} id={row.id} size={26} />
				<span class="name">{row.name}</span>
				<span class="total">{points(row.total)}</span>
			</li>
		{/each}
	</ol>
</Sheet>

<style>
	.title {
		margin: 0 0 var(--ui-space-3);
		font: var(--ui-text-heading);
	}

	/* A group of rows, each apart from the next by a line. */
	.rows {
		margin: 0;
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		min-height: var(--ui-size-touch);
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	li:last-child {
		border-bottom: 0;
	}

	.place {
		flex: none;
		min-width: var(--ui-space-4);
		color: var(--ui-muted);
		font-weight: 700;
	}

	.name {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.total {
		flex: none;
		font-weight: 700;
	}
</style>
