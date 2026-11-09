<script lang="ts">
	// The reveal, as the production client lays it out in the place it fills: the question, unless the
	// place is tight, and the two halves under it, taking the rest of the height.
	import type { DilemmaPhaseViews } from '@partydita/protocol';
	import { halfLabel } from '../duel';
	import type { DuelLayout } from '../layout';
	import Duel from '../parts/Duel.svelte';
	import Option from '../parts/Option.svelte';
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
	<Duel sideBySide={layout.sideBySide} or={play.t('or')}>
		{#snippet half(side, compact)}
			<Option
				{side}
				text={view.dilemma.options[side]}
				look="open"
				{compact}
				sideBySide={layout.sideBySide}
				label={halfLabel(play.kit, side, view.dilemma.options[side])}
				yours={play.t('choose.yourPick')}
			/>
		{/snippet}
	</Duel>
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
