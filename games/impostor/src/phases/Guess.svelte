<script lang="ts">
	// The caught impostor's last chance, as the production client's: they pick the word among the
	// options, with the tries the server gives them, and a tried one is dimmed. Everyone else reads
	// that they're guessing, and sees the options dimmed.
	import { impostorGuessWord, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		note,
	}: {
		view: ImpostorPhaseViews['impostor_guess'];
		screen: Screen;
		play: Play;
		/** A pick is on its way. */
		sending: boolean;
		note: Snippet;
	} = $props();

	const guess = $derived(view.guess);
	const mine = $derived(!screen.watching && guess.impostorId === screen.you);
</script>

<div class="phase">
	<h3 class="title">
		{mine ? play.t('guess.yours') : play.t('guess.theirs', { name: play.nameOf(guess.impostorId) })}
	</h3>
	{#if mine}
		<p class="tries">
			{guess.attemptsLeft === 1
				? play.t('guess.oneTry')
				: play.t('guess.tries', { count: guess.attemptsLeft })}
		</p>
	{/if}
	<ul class="options">
		{#each guess.options as word, index (index)}
			<li>
				<button
					type="button"
					class="chip"
					disabled={!mine ||
						guess.tried.includes(index) ||
						!screen.live ||
						sending ||
						guess.attemptsLeft === 0}
					onclick={() => play.send('guess', impostorGuessWord(view.round, index))}
				>
					{word}
				</button>
			</li>
		{/each}
	</ul>
	{@render note()}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		text-align: center;
	}

	h3,
	p {
		margin: 0;
	}

	.title {
		font-size: 18px;
		font-weight: 800;
	}

	.tries {
		color: rgb(255 255 255 / 70%);
	}

	.options {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	/* A choice chip, as Material draws one. */
	.chip {
		box-sizing: border-box;
		min-height: 32px;
		margin: 0;
		padding: 4px 16px;
		border: 1px solid var(--kit-outline-variant);
		border-radius: 8px;
		background: transparent;
		color: var(--kit-on-surface);
		font: inherit;
		font-size: 16px;
		font-weight: 500;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.chip:hover:not(:disabled) {
			background: rgb(255 255 255 / 8%);
		}
	}

	.chip:active:not(:disabled) {
		background: rgb(255 255 255 / 10%);
	}

	.chip:disabled {
		border-color: rgb(var(--kit-on-surface-rgb) / 12%);
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	.chip:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible) {
		outline: none;
	}
</style>
