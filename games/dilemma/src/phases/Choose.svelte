<script lang="ts">
	// The pick, as the production client lays it out in the place it fills: the question, unless the
	// place is tight; to one who watches, first, that they play from the next dilemma, on a panel, or
	// in a muted line where the place is tight; and the two options under them, taking the rest of the
	// height.
	import { Panel } from '@partydita/game-kit';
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
		watching,
		layout,
	}: {
		view: DilemmaPhaseViews['choose'];
		play: Play;
		/** The player has no seat this dilemma. */
		watching: boolean;
		layout: DuelLayout;
	} = $props();
</script>

<div class="phase">
	{#if !layout.tight}
		<Question text={play.t('question')} {layout} />
	{/if}
	{#if watching}
		{#if layout.tight}
			<p class="watching muted">{play.t('watching')}</p>
		{:else}
			<div class="watching">
				<Panel><p class="said">{play.t('watching')}</p></Panel>
			</div>
		{/if}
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

	p {
		margin: 0;
	}

	.watching {
		flex: none;
		margin-bottom: 10px;
		text-align: center;
	}

	.said {
		font-weight: 700;
	}

	.muted {
		margin-bottom: 4px;
		color: rgb(255 255 255 / 70%);
	}
</style>
