<script lang="ts">
	// The caught impostor's last chance, as the production client's: they pick the word among the
	// options, with the tries the server gives them, two to a row, and a tried one is struck out,
	// ringed as a wrong answer and dimmed. Someone in the audience guesses too, over the same options,
	// those tried struck out: their pick is ringed as anything picked, with a check, at once, and
	// stays theirs, since no private view says it, and another tap changes it. Everyone else reads,
	// under the impostor's face, that they're guessing, and sees the options dimmed. On a computer,
	// the options go four to a row, across the phase's width.
	import { Face, Icon, ICONS, Ring, shownChoice, type ChoiceTap } from '@partydita/game-kit';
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
	{#if !mine}
		<Face seat={play.seatOf(guess.impostorId)} id={guess.impostorId} size={64} />
	{/if}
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
			{@const tried = guess.tried.includes(index)}
			{@const disabled =
				!(mine || screen.detective) ||
				tried ||
				!screen.live ||
				guess.attemptsLeft === 0 ||
				(mine && sending)}
			<li>
				<button
					type="button"
					class="option"
					aria-pressed={screen.detective ? picked === index : undefined}
					{disabled}
					onclick={() => pick(index)}
				>
					<span class={{ fill: true, faded: disabled, tried }}>
						{#if picked === index}
							<Icon icon={ICONS.checkCircle} size={18} />
						{/if}
						<span class="word">{word}</span>
					</span>
					{#if tried}
						<Ring tone="danger" radius="var(--ui-radius-option)" />
					{:else if picked === index}
						<Ring radius="var(--ui-radius-option)" />
					{/if}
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
		align-items: center;
		padding-top: var(--ui-space-2);
		text-align: center;
	}

	h3,
	p {
		margin: 0;
	}

	.title {
		margin-top: var(--ui-space-3);
		font: var(--ui-text-heading);
	}

	.tries {
		margin-top: var(--ui-space-1);
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	/* Two to a row, each as wide as the other, apart by the room their rings take. */
	.options {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ui-space-3);
		width: 100%;
		max-width: var(--kit-piece);
		margin: var(--ui-space-4) 0 0;
		padding: 0;
		list-style: none;
	}

	/* What the ring and a press reach, the option drawn inside it, so that a spent one's rings
	   don't fade with it. */
	.option {
		position: relative;
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-option);
		background: none;
		color: var(--ui-text);
		font: var(--ui-text-option);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.option:disabled {
		cursor: default;
	}

	.fill {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		height: 100%;
		min-height: var(--ui-size-option);
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-option);
		background: var(--ui-surface);
	}

	.word {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	/* One already tried, struck out. */
	.tried .word {
		text-decoration: line-through;
	}

	/* The one look of what can't be used. */
	.faded {
		opacity: var(--ui-disabled);
	}

	/* Under a mouse, as game-kit's choices: a press presses it in. */
	@media (hover: hover) {
		.option:hover:not(:disabled) .fill {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 6%), rgb(var(--ui-text-rgb) / 6%));
		}
	}

	.option:active:not(:disabled) .fill {
		background-image: linear-gradient(rgb(var(--ui-text-rgb) / 10%), rgb(var(--ui-text-rgb) / 10%));
	}

	.option:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .option:focus:not(:focus-visible) {
		outline: none;
	}

	:global(html[data-layout='computer']) .options {
		grid-template-columns: repeat(4, minmax(0, 1fr));
		max-width: none;
	}

	/* On a phone turned sideways, whose height is short, all four in a row too, closer under it. */
	:global(html[data-sideways]) .phase {
		padding-top: 0;
	}

	:global(html[data-sideways]) .title {
		margin-top: var(--ui-space-1);
	}

	:global(html[data-sideways]) .options {
		grid-template-columns: repeat(4, minmax(0, 1fr));
		max-width: none;
	}

	:global(html[data-sideways]) .fill {
		padding-inline: var(--ui-space-2);
	}
</style>
