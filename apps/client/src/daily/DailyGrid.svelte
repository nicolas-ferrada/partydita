<script lang="ts">
	// A day's questions as the production client's grid: one square each, in their order, in the
	// theme's success with a check where the player got it right and in its danger with a cross where
	// they didn't, so that the mark says it as well as the color, and in its raised tone, with no
	// mark, for those still to play. Screen readers hear each one's number and how it went. The same
	// on the card as on the screen.
	import type { I18n } from '@partydita/ui';
	import { rightAt } from './dailyStatus';
	import { CHECK_ICON, CLOSE_ICON } from './dailyIcons';

	let {
		i18n,
		mask,
		count,
		step = count,
		size = 44,
	}: {
		i18n: Pick<I18n, 't'>;
		/** The right answers, one bit per question, the first question's the lowest, as the server sent it. */
		mask: number;
		/** How many questions the day had. */
		count: number;
		/** How many of them are closed, the rest still to play: all of them once the play is finished. */
		step?: number;
		/** Each square's side, in CSS pixels. */
		size?: number;
	} = $props();

	const LABELS = { right: 'daily.right', wrong: 'daily.wrong', toPlay: 'daily.toPlay' } as const;
	const squares = $derived(
		Array.from({ length: count }, (_, index) => {
			const look: keyof typeof LABELS =
				index >= step ? 'toPlay' : rightAt(mask, index) ? 'right' : 'wrong';
			return { index, look };
		}),
	);
	const mark = $derived(Math.round(size * 0.55));
</script>

<ol class="grid" style:--size="{size}px">
	{#each squares as { index, look } (index)}
		<li class={['square', look]}>
			<span role="img" aria-label={i18n.t(LABELS[look], { index: index + 1 })}>
				{#if look !== 'toPlay'}
					<svg viewBox="0 0 24 24" width={mark} height={mark} aria-hidden="true" focusable="false">
						<path d={look === 'right' ? CHECK_ICON : CLOSE_ICON} />
					</svg>
				{/if}
			</span>
		</li>
	{/each}
</ol>

<style>
	.grid {
		display: flex;
		justify-content: center;
		gap: calc(var(--size) * 2 / 11);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Danger where it was wrong and success where it was right, both fills, with the ink's marks.
	   Square, its side the size asked for, or less where the column is narrower than the grid, as
	   on a small phone zoomed in. */
	.square {
		display: flex;
		flex: 0 1 auto;
		width: var(--size);
		min-width: 0;
		aspect-ratio: 1;
		border-radius: calc(var(--size) / 4);
		background: var(--ui-danger);
		fill: var(--ui-ink);
	}

	.square span {
		display: grid;
		flex: 1;
		place-items: center;
	}

	.right {
		background: var(--ui-success);
	}

	.toPlay {
		background: var(--ui-raised);
	}
</style>
