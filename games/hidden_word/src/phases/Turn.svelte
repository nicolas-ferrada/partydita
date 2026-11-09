<script lang="ts">
	// A turn's phase, under the header and the turn order, as the production client's: the word's
	// category at its top.
	import type { HiddenWordPhaseViews } from '@partydita/protocol';
	import Category from '../parts/Category.svelte';

	let { view }: { view: HiddenWordPhaseViews['turn'] } = $props();
</script>

<Category category={view.category} />
