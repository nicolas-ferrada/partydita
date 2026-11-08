<script lang="ts">
	// The caught impostor's last chance: they pick the word among the options, with the tries the
	// server gives them, and a wrong one is marked as tried. Everyone else watches them pick.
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
	<p class="lead">
		{mine ? play.t('guess.yours') : play.t('guess.theirs', { name: play.nameOf(guess.impostorId) })}
	</p>
	<p class="attempts">{play.t('guess.attempts', { attempts: guess.attemptsLeft })}</p>
	<ul class="options">
		{#each guess.options as word, index (index)}
			{@const tried = guess.tried.includes(index)}
			<li>
				{#if mine}
					<button
						type="button"
						class={{ option: true, tried }}
						disabled={tried || !screen.live || sending || guess.attemptsLeft === 0}
						onclick={() => play.send('guess', impostorGuessWord(view.round, index))}
					>
						{tried ? play.t('guess.wrong', { word }) : word}
					</button>
				{:else}
					<span class={{ option: true, tried }}>
						{tried ? play.t('guess.wrong', { word }) : word}
					</span>
				{/if}
			</li>
		{/each}
	</ul>
	{@render note()}
</div>

<style>
	.phase {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	p {
		margin: 0;
		text-align: center;
	}

	.lead {
		font-size: 1.125rem;
		font-weight: 700;
	}

	.attempts {
		opacity: 0.85;
	}

	.options {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.option {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		width: 100%;
		min-height: 48px;
		padding: 6px 10px;
		border: 2px solid transparent;
		border-radius: 12px;
		background: rgb(255 255 255 / 10%);
		color: inherit;
		font: inherit;
		font-weight: 700;
		text-align: center;
		overflow-wrap: anywhere;
	}

	button.option {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		button.option:hover:not(:disabled) {
			background: rgb(255 255 255 / 18%);
		}
	}

	button.option:active:not(:disabled) {
		transform: scale(0.97);
	}

	button.option:disabled {
		cursor: default;
	}

	.tried {
		border-color: #ff5d73;
		opacity: 0.6;
	}

	button.option:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	:global(html:not([data-gamepad])) button.option:focus:not(:focus-visible) {
		outline: none;
	}
</style>
