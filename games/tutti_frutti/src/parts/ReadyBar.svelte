<script lang="ts">
	// Ready, in the review and the round's result: what the room said of the player's last ask, and
	// Ready, with how many of the people at the table who are here are, never a bot, which the room
	// never waits for. Pressed once: it stays dimmed once said, and while it's on its way or the room
	// opens again. On a computer, at the end of its row.
	import { GameButton, readyOf } from '@partydita/game-kit';
	import type { Snippet } from 'svelte';
	import type { Play } from '../play';

	let {
		view,
		play,
		live,
		sending,
		onready,
		note,
	}: {
		/** Who the step waits for, and who said they're ready. */
		view: { readonly players: readonly string[]; readonly ready: readonly string[] };
		play: Play;
		/** The room is live: while it opens again, Ready waits. */
		live: boolean;
		/** Ready is on its way. */
		sending: boolean;
		onready: () => void;
		/** What the room said of the player's last ask. */
		note: Snippet;
	} = $props();

	// The game's bots never say they're ready, and the room never waits for them.
	const count = $derived(readyOf(view, play.seatOf, { bots: false }));
	const ready = $derived(view.ready.includes(play.you));
</script>

<div class="ready">
	{@render note()}
	<div class="go">
		<GameButton disabled={ready || !live || sending} onclick={onready}>
			{play.t('ready', count)}
		</GameButton>
	</div>
</div>

<style>
	/* No wider than the production client's column, centered in a wider one. */
	.ready {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	/* On a computer, as wide as the phase over it, Ready at its end, as wide as half a card. */
	:global(html[data-layout='computer']) .ready {
		max-width: none;
	}

	:global(html[data-layout='computer']) .go {
		align-self: flex-end;
		width: calc(var(--kit-piece) / 2);
		max-width: 100%;
	}
</style>
