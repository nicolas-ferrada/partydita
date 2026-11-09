<script lang="ts">
	// STOP!'s bar, at the foot of the sheet as the production client's: what the room said of the
	// player's last ask over it, how many categories are filled, and the big yellow button, which
	// says how many are left to fill before it can be pressed, or that nobody may call it in this
	// game. With the phone's keyboard open over the page's foot, it sits right above the keyboard.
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
				<GameButton yellow disabled={disabled || say.kind !== 'ready'} onclick={onbasta}>
					{label}
				</GameButton>
			</div>
		</div>
	</div>
</div>

<style>
	/* Lifted by as much as the phone's keyboard covers the page's foot, which the game marks. */
	.bar {
		padding: 0 16px 12px;
		margin-bottom: var(--keyboard, 0px);
		background: rgb(0 0 0 / 18%);
	}

	/* No wider than the production client's column, centered in a wider one. */
	.column {
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 12px;
		padding-top: 8px;
	}

	.count {
		flex: none;
		font-size: 18px;
		font-weight: 800;
	}

	/* The button takes what the count leaves of the row. */
	.go {
		flex: 1;
		min-width: 0;
	}
</style>
