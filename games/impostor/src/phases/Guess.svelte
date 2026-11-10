<script lang="ts">
	// The caught impostor's last chance, as the production client's: they pick the word among the
	// options, with the tries the server gives them, and a tried one is dimmed. Someone in the
	// audience guesses too, over the same options, those tried dimmed: their pick is filled, with a
	// check, at once, and stays theirs, since no private view says it, and another tap changes it.
	// Everyone else reads that the impostor is guessing, and sees the options dimmed.
	import { Icon, ICONS, shownChoice, type ChoiceTap } from '@partydita/game-kit';
	import { impostorGuessWord, type ImpostorPhaseViews } from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { AskNote } from '../asks';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		said,
		heard,
		note,
	}: {
		view: ImpostorPhaseViews['impostor_guess'];
		screen: Screen;
		play: Play;
		/** A pick is on its way: the impostor's tries are counted, so they wait for its answer. */
		sending: boolean;
		/** What the room said of the player's last action that didn't go through. */
		said: AskNote | undefined;
		/** The player's private view as it came, to tell a newer one. */
		heard: unknown;
		note: Snippet;
	} = $props();

	const guess = $derived(view.guess);
	const mine = $derived(!screen.watching && guess.impostorId === screen.you);
	// Raw, so that the private view it holds stays the one that came.
	let tapped = $state.raw<ChoiceTap<number> | null>(null);
	// The audience's pick: no view of the seat ever says it, so only their tap shows it.
	const picked = $derived(
		screen.detective
			? shownChoice(tapped, {
					question: view.round,
					heard,
					failed: said?.ask === 'guess',
					server: null,
					audience: true,
				})
			: null,
	);

	const pick = (index: number): void => {
		if (screen.detective) tapped = { choice: index, question: view.round, heard };
		play.send('guess', impostorGuessWord(view.round, index));
	};
</script>

<div class="phase">
	<h3 class="title">
		{#if mine}
			{play.t('guess.yours')}
		{:else if screen.detective}
			{play.t('audience.guess')}
		{:else}
			{play.t('guess.theirs', { name: play.nameOf(guess.impostorId) })}
		{/if}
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
					class={{ chip: true, on: picked === index }}
					aria-pressed={screen.detective ? picked === index : undefined}
					disabled={!(mine || screen.detective) ||
						guess.tried.includes(index) ||
						!screen.live ||
						guess.attemptsLeft === 0 ||
						(mine && sending)}
					onclick={() => pick(index)}
				>
					{#if picked === index}
						<Icon icon={ICONS.check} size={18} />
					{/if}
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

	/* Picked, as Material fills a selected chip, with a check before its word. */
	.chip.on {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding-left: 8px;
		border-color: transparent;
		background: var(--kit-picked);
		color: var(--kit-on-picked);
	}

	@media (hover: hover) {
		.chip:hover:not(:disabled):not(.on) {
			background: rgb(255 255 255 / 8%);
		}
	}

	.chip:active:not(:disabled):not(.on) {
		background: rgb(255 255 255 / 10%);
	}

	.chip:disabled {
		border-color: rgb(var(--kit-on-surface-rgb) / 12%);
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	.chip.on:disabled {
		border-color: transparent;
		background: rgb(var(--kit-on-surface-rgb) / 12%);
	}

	.chip:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible) {
		outline: none;
	}
</style>
