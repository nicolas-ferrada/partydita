<script lang="ts">
	// A round's place, under the banner: the round's game plays there with its own screen and frame,
	// as the app's round player draws it, once a round, as the room says which is in progress (see
	// playRounds.ts). While the round's game loads, or where it failed to, the app says so in the
	// middle of it, and for a game this version doesn't have, its card.
	import type { GameSnapshot, Readable, RoundPlayer } from '@partydita/game-kit';
	import { untrack } from 'svelte';
	import { playRounds } from '../playRounds';

	let {
		rounds,
		room,
	}: {
		/** The app's way to play a round of another game. */
		rounds: RoundPlayer;
		/** The match's room, now and on every change. */
		room: Readable<GameSnapshot>;
	} = $props();

	// The rounds play for as long as the place shows, whatever the room's changes read meanwhile.
	const play = (place: HTMLElement): (() => void) => untrack(() => playRounds(rounds, room, place));
</script>

<div class="round" {@attach play}></div>

<style>
	.round {
		position: relative;
		display: grid;
		place-items: center;
		height: 100%;
	}

	/* The round's game fills the place, over the round before it while that one's exit plays. */
	.round > :global(.game) {
		position: absolute;
		inset: 0;
	}
</style>
