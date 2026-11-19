<script lang="ts">
	// The word's only clue, its category, over its board, as big as reads at a glance: its icon and
	// its name, centered, as the view names it in the room's language. The same over every turn of the
	// word and over its result, so that the clue is always where the word is. Smaller on a short
	// place, as the board's tiles are.
	import { categoryIcon, Icon } from '@partydita/game-kit';
	import type { HiddenWordCategory } from '@partydita/protocol';

	let { category, short = false }: { category: HiddenWordCategory; short?: boolean } = $props();
</script>

<p class={{ clue: true, short }}>
	<Icon icon={categoryIcon(category.id)} size={short ? 18 : 22} />
	<span class="name">{category.name}</span>
</p>

<style>
	/* One line, centered, a long name breaking rather than cut: the icon heads its first line. */
	.clue {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		margin: 0;
		font: var(--ui-text-heading);
		line-height: 1.1;
		text-align: center;
	}

	.clue.short {
		font: var(--ui-text-subheading);
	}

	.name {
		min-width: 0;
		overflow-wrap: anywhere;
	}
</style>
