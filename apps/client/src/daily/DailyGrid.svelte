<script lang="ts">
	// A day's questions as the production client's grid: one square each, in their order, mint with
	// a check where the player got it right and pink with a cross where they didn't, so that the mark
	// says it as well as the color. Screen readers hear each one's number and how it went.
	import Icon from '@partydita/game-kit/Icon';
	import { ICONS } from '@partydita/game-kit/icons';
	import type { I18n } from '@partydita/ui';

	let {
		i18n,
		mask,
		count,
		size = 44,
	}: {
		i18n: Pick<I18n, 't'>;
		/** The right answers, one bit per question, the first question's the lowest, as the server sent it. */
		mask: number;
		/** How many questions the day had. */
		count: number;
		/** Each square's side, in CSS pixels. */
		size?: number;
	} = $props();

	const squares = $derived(
		Array.from({ length: count }, (_, index) => ({
			index,
			// The mask's bits read one by one: no more than the day's few questions.
			right: Math.floor(mask / 2 ** index) % 2 === 1,
		})),
	);
</script>

<ol class="grid" style:--size="{size}px">
	{#each squares as { index, right } (index)}
		<li
			class={{ square: true, right }}
			role="img"
			aria-label={i18n.t(right ? 'daily.right' : 'daily.wrong', { index: index + 1 })}
		>
			<Icon icon={right ? ICONS.check : ICONS.close} size={Math.round(size * 0.55)} />
		</li>
	{/each}
</ol>

<style>
	.grid {
		display: flex;
		justify-content: center;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* Pink, the production client's wrong, and mint where it was right, the ink on both. */
	.square {
		display: grid;
		place-items: center;
		width: var(--size);
		height: var(--size);
		border-radius: calc(var(--size) / 4.5);
		background: var(--kit-pink);
		color: var(--kit-ink);
	}

	.right {
		background: var(--kit-mint);
	}
</style>
