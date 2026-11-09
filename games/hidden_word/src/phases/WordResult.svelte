<script lang="ts">
	// A word's result, as the production client's: the word's category, over the whole word.
	import type { HiddenWordPhaseViews } from '@partydita/protocol';
	import Category from '../parts/Category.svelte';

	let { view }: { view: HiddenWordPhaseViews['word_result'] } = $props();
</script>

<Category category={view.category} />
