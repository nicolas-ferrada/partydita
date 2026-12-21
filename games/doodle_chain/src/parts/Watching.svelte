<script lang="ts">
	// A turn for one who doesn't work in it: one with no seat reads that they watch, someone in the
	// audience that the albums show at the end; and who's done. A player whose own part of the turn
	// hasn't come yet reads only who's done, for the moment it takes. In a round of the Zapping, one
	// with no seat reads only that they watch, as the table says it: the match says when they play.
	import { AudienceWait, Panel, watchingLineOf } from '@partydita/game-kit';
	import type { DoodleTurnView } from '@partydita/protocol';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import Progress from './Progress.svelte';

	let { view, screen, play }: { view: DoodleTurnView; screen: Screen; play: Play } = $props();
</script>

<div class="watching">
	{#if screen.inAudience}
		<AudienceWait text={play.t('audience.turn')} />
	{:else if screen.watching}
		<Panel><p>{watchingLineOf(screen, play.t('watching'), play.kit)}</p></Panel>
	{/if}
	<Progress {view} {play} />
</div>

<style>
	.watching {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		width: 100%;
		max-width: var(--kit-piece);
		margin: var(--ui-space-3) auto 0;
		font: var(--ui-text-subheading);
		text-align: center;
	}

	p {
		margin: 0;
	}
</style>
