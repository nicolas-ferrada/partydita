<script lang="ts">
	// The reveal, as the production client lays it out in the place it fills: the question, unless the
	// place is tight, and the two options under it, taking the rest of the height.
	import type { DilemmaPhaseViews } from '@partydita/protocol';
	import type { DuelLayout } from '../layout';
	import Duel from '../parts/Duel.svelte';
	import Question from '../parts/Question.svelte';
	import type { Play } from '../play';

	let {
		view,
		play,
		layout,
	}: { view: DilemmaPhaseViews['reveal']; play: Play; layout: DuelLayout } = $props();
</script>

<div class="phase">
	{#if !layout.tight}
		<Question text={play.t('question')} {layout} />
	{/if}
	<Duel options={view.dilemma.options} sideBySide={layout.sideBySide} />
</div>

<style>
	/* The phase's whole height, which the options take what's left of. */
	.phase {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}
</style>
