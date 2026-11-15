<script lang="ts">
	// STOP!'s bar, at the foot of the sheet as the production client's: what the room said of the
	// player's last ask over it, how many categories are filled, in a chip, and the big yellow button,
	// which says how many are left to fill before it can be pressed, or that nobody may call it in
	// this game. With the phone's keyboard open over the page's foot, it sits right above the keyboard.
	// On a computer, the count at the bar's start and the button at its end.
	import { GameButton } from '@partydita/game-kit';
	import type { Snippet } from 'svelte';
	import type { BastaSay } from '../fields';
	import type { Play } from '../play';

	let {
		filled,
		total,
		say,
		disabled,
		play,
		onbasta,
		note,
	}: {
		/** How many categories count toward STOP!. */
		filled: number;
		total: number;
		say: BastaSay;
		/** It can't be pressed now, ready as it may be: while the room opens again, or it's on its way. */
		disabled: boolean;
		play: Play;
		onbasta: () => void;
		/** What the room said of the player's last ask. */
		note: Snippet;
	} = $props();

	const label = $derived.by(() => {
		if (say.kind === 'off') return play.t('writing.off');
		if (say.kind === 'ready') return play.t('writing.basta');
		return say.count === 1
			? play.t('writing.leftOne')
			: play.t('writing.leftMany', { count: say.count });
	});
</script>

<div class="bar">
	<div class="column">
		{@render note()}
		<div class="row">
			<span class="count">{play.t('writing.filled', { filled, total })}</span>
			<div class="go">
				<GameButton disabled={disabled || say.kind !== 'ready'} onclick={onbasta}>
					{label}
				</GameButton>
			</div>
		</div>
	</div>
</div>

<style>
	/* Lifted by as much as the phone's keyboard covers the page's foot, which the game marks. */
	.bar {
		padding: 0 var(--ui-space-4) var(--ui-space-3);
		margin-bottom: var(--keyboard, 0px);
	}

	/* No wider than the production client's column, centered in a wider one. */
	.column {
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.row {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		padding-top: var(--ui-space-2);
	}

	/* A chip as tall as the button beside it. */
	.count {
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		min-width: var(--ui-size-control);
		height: var(--ui-size-control);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-button-small);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-button-small);
		white-space: nowrap;
	}

	/* The button takes what the count leaves of the row. */
	.go {
		flex: 1;
		min-width: 0;
	}

	/* On a computer, as wide as the phase over it and as far from the sides and the foot as the frame
	   keeps the rest there: the count at the start, the button at the end, as wide as half a card. */
	:global(html[data-layout='computer']) .bar {
		padding: 0 var(--ui-space-7) var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .column {
		max-width: none;
	}

	:global(html[data-layout='computer']) .go {
		flex: 0 1 calc(var(--kit-piece) / 2);
		margin-inline-start: auto;
	}
</style>
