<script lang="ts">
	// The player's own round, as the production client lists it under its fold: each category in the
	// round's order, a player's or the host's own with a person before it, the player's answer, struck
	// where it scored nothing, a word not allowed hidden and no answer as a dash, and what it scored,
	// as the server counted it. Only on the player's own screen.
	import { Icon } from '@partydita/game-kit';
	import { ICONS } from '../icons';
	import type { Play } from '../play';
	import type { RoundAnswer } from '../result';

	let { answers, play }: { answers: readonly RoundAnswer[]; play: Play } = $props();

	const textOf = (answer: RoundAnswer): string =>
		answer.blocked ? play.t('result.blocked') : (answer.text ?? play.t('result.none'));
</script>

<ul class="answers">
	{#each answers as answer (answer.id)}
		<li class="answer">
			<span class={{ category: true, written: answer.written }}>
				{#if answer.written}<span class="own"><Icon icon={ICONS.person} size={14} /></span
					>{/if}{answer.name}
			</span>
			{#if answer.struck}
				<s class="text">{textOf(answer)}</s>
			{:else}
				<span class="text">{textOf(answer)}</span>
			{/if}
			<span class="points">{answer.points}</span>
		</li>
	{/each}
</ul>

<style>
	.answers {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.answer {
		display: flex;
		gap: var(--ui-space-2);
		align-items: baseline;
		padding: var(--ui-space-1) 0;
	}

	/* Two parts to the category, three to the answer, as the production client shares the row, so
	   that the answers line up whatever the categories' names. */
	.category {
		flex: 2 1 0;
		min-width: 0;
		color: var(--ui-muted);
		overflow-wrap: anywhere;
	}

	.own {
		display: inline-flex;
		margin-inline-end: var(--ui-space-1);
		vertical-align: middle;
	}

	.text {
		flex: 3 1 0;
		min-width: 0;
		overflow-wrap: anywhere;
	}

	/* Wide enough for two digits, so that one doesn't shift the answers of its row. */
	.points {
		flex: none;
		min-width: 2ch;
		font-weight: 700;
		text-align: end;
	}
</style>
