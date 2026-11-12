<script lang="ts">
	// The game's questions, as the production client lists them on its podium: each revealed one in
	// order, with its category's icon, its number and its words, and its right answer with a check
	// under them, and its report, thanked once the room takes it.
	import { Icon, ICONS } from '@partydita/game-kit';
	import type { QuizPastQuestion } from '@partydita/protocol';
	import { categoryIcon } from '../categories';
	import type { Play } from '../play';
	import type { Reporting } from '../report';
	import Report from './Report.svelte';

	let {
		history,
		play,
		reporting,
		seated,
	}: {
		/** Every revealed question, in order. */
		history: readonly QuizPastQuestion[];
		play: Play;
		reporting: Reporting;
		/** The player has a seat, and may report. */
		seated: boolean;
	} = $props();
</script>

<ol class="played">
	{#each history as { cat, text, options, correct }, index (index)}
		<li>
			<Report {play} {reporting} {index} {seated}>
				<div class="question">
					<span class="category"><Icon icon={categoryIcon(cat)} size={18} /></span>
					<div class="about">
						<p class="text">{index + 1}. {text}</p>
						<p class="answer">
							<span class="check"><Icon icon={ICONS.checkCircle} size={16} /></span>
							<span class="right">{options[correct]}</span>
						</p>
						{#if reporting.taken.includes(index)}
							<p class="thanks">{play.t('report.thanks')}</p>
						{/if}
					</div>
				</div>
			</Report>
		</li>
	{/each}
</ol>

<style>
	.played {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		padding: var(--ui-space-2) 0;
	}

	.question {
		display: flex;
		align-items: flex-start;
	}

	.category {
		display: inline-flex;
		flex: none;
		margin: 2px var(--ui-space-2) 0 0;
		color: var(--ui-muted);
	}

	.about {
		flex: 1;
		min-width: 0;
	}

	p {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.answer {
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
	}

	.check {
		display: inline-flex;
		flex: none;
		color: var(--ui-success);
	}

	.right {
		min-width: 0;
		font-weight: 700;
	}

	/* At the sky's foot, where under a bubble the quieter words come short of 4.5:1: in the theme's
	   words. */
	.thanks {
		font: var(--ui-text-small);
	}
</style>
