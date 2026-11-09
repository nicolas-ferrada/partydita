<script lang="ts">
	// A hand, as it's played and as it settles: one screen in the production client, its parts
	// changing with the phase. For now, the table's top, with the game's goal under its title; the
	// deck, whom the player plays against, their hand, everyone else's and the result come with their
	// own tickets.
	import { Panel } from '@partydita/game-kit';
	import type { Play } from '../play';

	let { play }: { play: Play } = $props();
</script>

<Panel>
	<p class="title">{play.t('table.title')}</p>
	<p class="caption">{play.t('table.goal')}</p>
</Panel>

<style>
	p {
		margin: 0;
	}

	/* The production client's table's top: its title 18/900, and the caption under it 700. */
	.title {
		font-size: 18px;
		font-weight: 900;
	}

	.caption {
		font-weight: 700;
	}
</style>
