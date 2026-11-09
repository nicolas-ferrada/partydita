<script lang="ts">
	// The word's category, its only clue, as the production client draws it over the board: its icon
	// in yellow and its name, as the view names it in the room's language, centered.
	import { categoryIcon, Icon } from '@partydita/game-kit';
	import type { HiddenWordCategory } from '@partydita/protocol';

	let { category }: { category: HiddenWordCategory } = $props();
</script>

<p class="category">
	<span class="icon"><Icon icon={categoryIcon(category.id)} size={22} /></span>
	<span class="name">{category.name}</span>
</p>

<style>
	.category {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		margin: 0;
	}

	.icon {
		display: flex;
		color: var(--kit-yellow);
	}

	.name {
		min-width: 0;
		font-size: 17px;
		font-weight: 800;
	}
</style>
