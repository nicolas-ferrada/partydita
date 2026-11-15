<script lang="ts">
	// A phase of the round, and on a computer the round's letter big at its left, as the founder's
	// design draws the writing: dark on the game's yellow, with "Everything with M" under it, in a
	// column of its own that stays in sight as the phase scrolls, the phase beside it. Screen readers
	// hear it as the header's letter, "The letter is M". On a phone the header shows the letter, and
	// this lays out only what it holds, as if it weren't there.
	import type { Snippet } from 'svelte';
	import type { Play } from '../play';

	let { letter, play, children }: { letter: string; play: Play; children: Snippet } = $props();
</script>

<div class="round">
	<div class="letter">
		<span class="box" role="img" aria-label="{play.t('writing.letterIs')} {letter}">{letter}</span>
		<span class="all" aria-hidden="true">{play.t('writing.allWith', { letter })}</span>
	</div>
	<div class="phase">{@render children()}</div>
</div>

<style>
	.round,
	.phase {
		display: contents;
	}

	.letter {
		display: none;
	}

	/* The letter's box, as the founder's design draws it beside the categories. */
	:global(html[data-layout='computer']) .round {
		--letter: 180px;
		display: grid;
		grid-template-columns: var(--letter) minmax(0, 1fr);
		align-items: start;
		gap: var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .phase {
		display: block;
		min-width: 0;
	}

	:global(html[data-layout='computer']) .letter {
		position: sticky;
		top: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.box {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--letter);
		height: var(--letter);
		border-radius: calc(2 * var(--ui-radius-card));
		background: var(--kit-yellow);
		color: var(--ui-ink);
		font-size: calc(0.6 * var(--letter));
		font-weight: 900;
		line-height: 1;
	}

	.all {
		color: var(--ui-muted);
		font: var(--ui-text-body);
		text-align: center;
	}
</style>
