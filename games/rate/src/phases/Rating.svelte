<script lang="ts">
	// Each but on screen in turn, whose number everyone but its author guesses, as the production
	// client's: which but of how many, the card with the but, then what a guess scores, as the API
	// documents it, over the numbers. A tap guesses, with the tap's sound, picked in yellow at once,
	// then as the room holds it: a guess it refused, or that got no answer, shows the one it holds, as
	// their view of the but coming again does. Another tap changes it until the reveal. Its author is
	// told it's theirs, with their number, or in streamer mode without it, which only the secret card
	// shows then, and has nothing to pick, and so has one who watches or has no number this round,
	// who is told they play from the next, as a round of a match only that they watch. How many of
	// those who may guess it did shows for everyone, as the view counts them: the author is secret, so
	// it's never counted here. Someone in the audience guesses as a player does, once the view seats
	// it, their tap staying theirs.
	// On a computer, the numbers lie in one row, as wide as the column, and how many guessed is the
	// table's row's to say, under the header.
	import { Panel, watchingLineOf, type AskNote, type ChoiceTap } from '@partydita/game-kit';
	import { RATE_GUESS_POINTS, rateGuess, type RatePhaseViews } from '@partydita/protocol';
	import type { AskKind } from '../asks';
	import ButCard from '../parts/ButCard.svelte';
	import Guesses from '../parts/Guesses.svelte';
	import type { Play } from '../play';
	import { guessTap, ratingPartOf, shownGuess } from '../rating';
	import type { Refusal } from '../refusals';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		said,
		heard,
	}: {
		view: RatePhaseViews['rating'];
		screen: Screen;
		play: Play;
		/** What the room said of the player's last action that didn't go through. */
		said: AskNote<AskKind, Refusal> | undefined;
		/** The player's private view as it came, to tell a newer one. */
		heard: unknown;
	} = $props();

	const id = $props.id();
	const part = $derived(ratingPartOf(screen));
	// Raw, so that the private view it holds stays the one that came, to tell a newer one by.
	let tapped = $state.raw<ChoiceTap<number> | null>(null);
	const picked = $derived(
		shownGuess(tapped, { view, heard, said, rating: screen.rating, audience: screen.inAudience }),
	);

	const guess = (value: number): void => {
		const action = rateGuess(view, value);
		if (action === null) return;
		tapped = guessTap(view, value, heard);
		play.sound.play('tap');
		play.send('guess', action);
	};
</script>

<div class="phase">
	<p class="of">{play.t('butOf', { n: view.index + 1, total: view.total })}</p>
	<div class="on-screen">
		<ButCard prompt={view.prompt} but={view.current.text} />
	</div>
	{#if part === 'watching'}
		<div class="part">
			<Panel><p class="panel">{watchingLineOf(screen, play.t('watching'), play.kit)}</p></Panel>
		</div>
	{:else if part === 'own' && screen.number !== null}
		<div class="part">
			<Panel>
				<p class="panel">
					{screen.streamerMode
						? play.t('rating.ownInCard')
						: play.t('rating.own', { number: screen.number })}
				</p>
			</Panel>
		</div>
	{:else if part === 'guess'}
		<div class="part">
			<p class="help" id="{id}-help">{play.t('rating.help', RATE_GUESS_POINTS)}</p>
			<Guesses {picked} disabled={!screen.live} labelledby="{id}-help" onguess={guess} />
		</div>
	{/if}
	<p class="count">
		{play.t('rating.count', { guessed: view.guessed, guessers: view.guessers })}
	</p>
</div>

<style>
	/* The production client's column, centered in a wider one. */
	.phase {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	p {
		margin: 0;
		text-align: center;
	}

	/* High on the sky, where the quieter words read whatever the bubbles behind them. */
	.of,
	.help {
		color: var(--ui-muted);
	}

	.of {
		font: var(--ui-text-label);
	}

	.on-screen {
		margin-top: var(--ui-space-2);
	}

	.part {
		margin-top: var(--ui-space-4);
	}

	.panel {
		font: var(--ui-text-subheading);
	}

	.help {
		margin-bottom: var(--ui-space-3);
		font: var(--ui-text-small);
	}

	/* Lower, the theme's words: at the sky's foot, under two bubbles, the quieter ones come short of
	   4.5:1. */
	.count {
		margin-top: var(--ui-space-3);
		font: var(--ui-text-small);
	}

	/* On a computer, as wide as the column, for the numbers' one row, its card still the production
	   client's width; how many guessed is in the table's row under the header. */
	:global(html[data-layout='computer']) .phase {
		max-width: none;
	}

	:global(html[data-layout='computer']) .count {
		display: none;
	}

	/* On a phone turned sideways, whose height is short, less room between them. */
	:global(html[data-sideways]) .part,
	:global(html[data-sideways]) .count {
		margin-top: var(--ui-space-2);
	}

	:global(html[data-sideways]) .help {
		margin-bottom: var(--ui-space-2);
	}
</style>
