<script lang="ts">
	// The dilemmas a game played, as the production client lists them on its podium: each with its
	// category's icon, which screen readers name, its number, and its two options, one over the other,
	// each after its letter, in a disc of its option's gradient as its card had it, and before how
	// many picked it, as the server counted them.
	import { Icon, optionFill } from '@partydita/game-kit';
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
						<span class="letter" style:--fill={optionFill(side)}>{letters[side]}</span>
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
		padding: var(--ui-space-2) 0;
	}

	.mark {
		display: flex;
		flex: none;
		margin: 2px var(--ui-space-2) 0 0;
		color: var(--ui-text);
	}

	.number {
		flex: none;
		margin-right: var(--ui-space-2);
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
		align-items: baseline;
		gap: var(--ui-space-2);
	}

	.side + .side {
		margin-top: var(--ui-space-1);
	}

	/* In a disc of its option's gradient, with ink words, as an answer's letter: the gradient's words
	   read whatever the sky behind. */
	.letter {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background-image: var(--fill);
		color: var(--ui-ink);
		font: var(--ui-text-key);
	}

	.option {
		flex: 1;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.count {
		flex: none;
		font-weight: 700;
	}
</style>
