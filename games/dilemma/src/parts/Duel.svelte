<script lang="ts">
	// The dilemma's two options, as the production client's two halves, the first in sky blue and the
	// second in pink, taking the rest of the phase's height: one over the other, or side by side, the
	// first on the left, as the layout says. Plain for now, each its option's words, with nothing to
	// press.
	import type { DilemmaPair } from '@partydita/protocol';

	let { options, sideBySide }: { options: DilemmaPair<string>; sideBySide: boolean } = $props();
</script>

<div class={{ duel: true, side: sideBySide }}>
	{#each options as text, i (i)}
		<div class={{ half: true, second: i === 1 }}>
			<span class="text">{text}</span>
		</div>
	{/each}
</div>

<style>
	.duel {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 12px;
		min-height: 0;
	}

	.side {
		flex-direction: row;
	}

	.half {
		display: grid;
		flex: 1;
		place-items: center;
		box-sizing: border-box;
		min-width: 0;
		min-height: 0;
		padding: 18px 20px;
		overflow: hidden;
		border-radius: 22px;
		background: var(--kit-sky);
		color: var(--kit-ink);
		font-size: 26px;
		font-weight: 800;
		line-height: 1.15;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.second {
		background: var(--kit-pink);
	}

	.side .half {
		padding: 20px 24px;
		font-size: 34px;
	}
</style>
