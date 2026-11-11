<script lang="ts">
	// A game's end under a frame that tells it whether the app offers sharing the game's result, as a
	// game's frame does, for the tests alone: never imported by a game.
	import type { ComponentProps } from 'svelte';
	import GameEnd from './GameEnd.svelte';
	import { tellShare, type ShareResult } from './share';

	let {
		share,
		end,
	}: {
		share: ShareResult | undefined;
		end: ComponentProps<typeof GameEnd>;
	} = $props();

	tellShare(() => share);
</script>

<GameEnd {...end} />
