<script lang="ts">
	// Each but on screen in turn, whose number everyone but its author guesses: for now, only one who
	// watches is told they'll play from the next round, as the production client's panel says it.
	import { Panel } from '@partydita/game-kit';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let { screen, play }: { screen: Screen; play: Play } = $props();
</script>

{#if screen.watching}
	<Panel><p class="watching">{play.t('watching')}</p></Panel>
{/if}

<style>
	.watching {
		margin: 0;
		font-weight: 700;
		text-align: center;
	}
</style>
