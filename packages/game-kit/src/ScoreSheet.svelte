<script lang="ts">
	// Everyone's points, from the score chip, at any moment of a game, as the production client's
	// sheet lists them: most first, each with their place, avatar, name and total, as the server
	// counted them.
	import Face from './Face.svelte';
	import { pointsOf, type SheetRow } from './points';
	import Sheet from './Sheet.svelte';
	import type { KitTranslate } from './texts';

	let {
		kit,
		rows,
		claimBack,
		onclose,
	}: {
		kit: KitTranslate;
		rows: readonly SheetRow[];
		claimBack: (onBack: () => void) => () => void;
		onclose: () => void;
	} = $props();

	const id = $props.id();
</script>

<Sheet label={kit('kit.scores')} {claimBack} {onclose}>
	<h2 id="{id}-title" class="title">{kit('kit.scores')}</h2>
	<ol class="rows" aria-labelledby="{id}-title">
		{#each rows as row, i (row.id)}
			<li>
				<span class="place">{i + 1}</span>
				<Face seat={row.seat} size={26} />
				<span class="name">{row.name}</span>
				<span class="total">{pointsOf(kit, row.total)}</span>
			</li>
		{/each}
	</ol>
</Sheet>

<style>
	.title {
		margin: 0 0 8px;
		font-size: 18px;
		font-weight: 900;
	}

	.rows {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: center;
		padding: 4px 0;
	}

	.place {
		flex: none;
		width: 24px;
		font-weight: 800;
	}

	.name {
		flex: 1;
		min-width: 0;
		margin-left: 10px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.total {
		flex: none;
		margin-left: 8px;
		font-weight: 800;
	}
</style>
