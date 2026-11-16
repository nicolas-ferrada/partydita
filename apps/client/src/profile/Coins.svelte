<script lang="ts">
	// A count of coins, earned by playing, by a coin: a disc in the primary's yellow with a ring
	// inside, as the players' own coins look wherever they show. The words for the eyes may be the
	// number alone, as "+18" after a game, and screen readers hear the whole count instead, "18 coins".
	let {
		text,
		label,
		size = 18,
	}: {
		/** What shows beside the coin. */
		text: string;
		/** What screen readers hear in its place. */
		label: string;
		/** The coin's size, in CSS pixels. */
		size?: number;
	} = $props();
</script>

<span class="coins">
	<svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
		<circle class="disc" cx="12" cy="12" r="10" />
		<circle class="ring" cx="12" cy="12" r="6" />
	</svg>
	<span aria-hidden="true">{text}</span>
	<span class="words">{label}</span>
</span>

<style>
	.coins {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		white-space: nowrap;
	}

	svg {
		flex: none;
	}

	.disc {
		fill: var(--ui-primary);
	}

	.ring {
		fill: none;
		stroke: var(--ui-ink);
		stroke-opacity: 0.3;
		stroke-width: 2;
	}

	/* For screen readers only. */
	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
