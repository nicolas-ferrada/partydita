<script lang="ts">
	// A day's questions as the production client's grid: one square each, in their order, mint with
	// a check where the player got it right and pink with a cross where they didn't, so that the mark
	// says it as well as the color, and plain grey, with no mark, for those of a play left halfway
	// still to play. Screen readers hear each one's number and how it went. In the production
	// client's palette on the card as on the screen.
	import { PALETTE } from '@partydita/game-kit/palette';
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

<ol
	class="grid"
	style:--size="{size}px"
	style:--right={PALETTE.mint}
	style:--wrong={PALETTE.pink}
	style:--ink={PALETTE.ink}
>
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

	/* Pink, the production client's wrong, and mint where it was right, the ink on both. */
	.square {
		flex: none;
		width: var(--size);
		height: var(--size);
		border-radius: calc(var(--size) / 4.5);
		background: var(--wrong);
		fill: var(--ink);
	}

	.square span {
		display: grid;
		place-items: center;
		width: 100%;
		height: 100%;
	}

	.right {
		background: var(--right);
	}

	.toPlay {
		background: rgb(255 255 255 / 22%);
	}
</style>
