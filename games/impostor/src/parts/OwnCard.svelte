<script lang="ts">
	// Where the player's own card shows, at the role's reveal and beside the clues and the discussion:
	// their card, from their private view, on their own screen; on a stream page, which never has one,
	// "Hidden on stream" in its place, full size for the big card and compact for the reminder, as the
	// production client covers it.
	import { HiddenOnStream } from '@partydita/game-kit';
	import type { HideWordMode } from '@partydita/protocol';
	import type { Play } from '../play';
	import type { Card } from '../screen';
	import SecretCard from './SecretCard.svelte';

	let {
		card,
		hideWord,
		play,
		onStream,
		big = false,
	}: {
		card: Card;
		hideWord: HideWordMode;
		play: Play;
		/** The screen is a stream page. */
		onStream: boolean;
		/** The role's reveal, rather than a reminder beside a phase. */
		big?: boolean;
	} = $props();
</script>

{#if !onStream}
	<SecretCard {card} {hideWord} {play} {big} />
{:else if big}
	<HiddenOnStream kit={play.kit} />
{:else}
	<p class="covered"><HiddenOnStream kit={play.kit} compact /></p>
{/if}

<style>
	.covered {
		margin: 0;
		text-align: center;
	}
</style>
