<script lang="ts">
	// A game's end under a frame that tells it whether the app offers sharing the game's result, and
	// playing it again, as a game's frame does, for the tests alone: never imported by a game.
	import type { ComponentProps } from 'svelte';
	import { tellAgain, type AskAgain } from './again';
	import GameEnd from './GameEnd.svelte';
	import { tellShare, type ShareResult } from './share';

	let {
		share,
		again,
		end,
	}: {
		share: ShareResult | undefined;
		again?: AskAgain | undefined;
		end: ComponentProps<typeof GameEnd>;
	} = $props();

	tellShare(() => share);
	tellAgain(() => again);
</script>

<GameEnd {...end} />
