<script lang="ts">
	// The dilemmas a game played, as the production client lists them on its podium: each with its
	// category's icon, which screen readers name, its number, and its two options, one over the other,
	// each after its letter in its option's color and before how many picked it, as the server
	// counted them.
	import { Icon } from '@partydita/game-kit';
	import type { DilemmaPair, DilemmaPast } from '@partydita/protocol';
	import { categoryIconOf } from '../icons';

	let {
		history,
		letters,
	}: {
		history: readonly DilemmaPast[];
		/** Each option's letter, the first's and the second's. */
		letters: DilemmaPair<string>;
	} = $props();
</script>

<ol class="history">
	{#each history as { cat, catName, options, counts }, i (i)}
		<li class="past">
			<span class="mark" role="img" aria-label={catName}>
				<Icon icon={categoryIconOf(cat)} size={18} />
			</span>
			<span class="number">{i + 1}.</span>
			<span class="sides">
				{#each options as option, side (side)}
					<span class="side">
						<span class={{ letter: true, second: side === 1 }}>{letters[side]}</span>
						<span class="option">{option}</span>
						<span class="count">{counts[side]}</span>
					</span>
				{/each}
			</span>
		</li>
	{/each}
</ol>

<style>
	.history {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* The icon and the number by the first option's line, the two options' lines beside them. */
	.past {
		display: flex;
		align-items: flex-start;
		padding: 6px 0;
	}

	.mark {
		display: flex;
		flex: none;
		margin: 2px 8px 0 0;
		color: var(--kit-on-surface);
	}

	.number {
		flex: none;
		margin-right: 6px;
	}

	.sides {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	/* The letter and the count a space from the words, which take the rest of the line and wrap. */
	.side {
		display: flex;
		gap: 0.25em;
	}

	.letter {
		flex: none;
		color: var(--kit-sky);
		font-weight: 900;
	}

	/* In the pink of words, which reads with a bubble behind it, where the option's own pink, on the
	   podium's foot, comes short of 4.5:1. */
	.letter.second {
		color: var(--kit-pink-words);
	}

	.option {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.count {
		flex: none;
		font-weight: 800;
	}
</style>
