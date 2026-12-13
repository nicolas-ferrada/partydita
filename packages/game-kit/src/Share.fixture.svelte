<script lang="ts">
	// A game's end under a frame that tells it whether the app offers sharing the game's result,
	// playing it again, and its family card, as a game's frame does, for the tests alone: never
	// imported by a game.
	import type { ComponentProps } from 'svelte';
	import { tellAgain, type AskAgain } from './again';
	import { tellFamily, type FamilyCard } from './family';
	import GameEnd from './GameEnd.svelte';
	import { tellShare, type ShareResult } from './share';

	let {
		share,
		again,
		family,
		end,
	}: {
		share: ShareResult | undefined;
		again?: AskAgain | undefined;
		family?: FamilyCard | undefined;
		end: ComponentProps<typeof GameEnd>;
	} = $props();

	tellShare(() => share);
	tellAgain(() => again);
	tellFamily(() => family);
</script>

<GameEnd {...end} />
