<script lang="ts">
	// A step's words, with the ones a description rescued lit up, by their place in the text split on
	// single spaces, as the contract counts them.
	import { wordsOf } from '../text';

	let { text, lit }: { text: string; lit: ReadonlySet<number> | undefined } = $props();

	// Each word with the space before it, but the first.
	const parts = $derived(
		wordsOf(text).map((word, index) => ({
			space: index > 0 ? ' ' : '',
			word,
			lit: lit?.has(index) === true,
		})),
	);
</script>

<!-- One text to a screen reader, its lit words marked. -->
<span class="words"
	>{#each parts as part, index (index)}{part.space}{#if part.lit}<mark>{part.word}</mark
			>{:else}{part.word}{/if}{/each}</span
>

<style>
	.words {
		overflow-wrap: anywhere;
	}

	/* A rescued word, on the primary's yellow. */
	mark {
		padding: 0 0.15em;
		border-radius: 0.25em;
		background: var(--ui-primary);
		color: var(--ui-ink);
	}
</style>
