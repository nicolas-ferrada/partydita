<script lang="ts">
	// The Daily Trivia's card, over the plaza, or on the room's panel among its other cards, as the
	// production client's home screen and lobby had it: its calendar and "Daily Trivia #14", then
	// what it is, the player's streak where they have one, and "Answer", never "Play", the name of
	// the plaza's own beside it; once today's play is finished, the grid, "4/5 · 3,870 pts" and the
	// streak, and "See my result"; and for a play left halfway,
	// the grid with the questions still to play, "Not finished · 2 of 5" and the streak, and
	// "Continue". Each opens its screen, a lesser action beside the plaza's own. Nothing where the
	// server has none. On the room's panel, on a short screen, only its title and its button, in
	// one row.
	import { DAILY_QUESTIONS } from '@partydita/protocol';
	import { Button, Icon, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import DailyGrid from './DailyGrid.svelte';
	import { isFinished, type DailyStatusStore } from './dailyStatus';
	import { dailyTitle, playedLine, streakLine } from './dailyTexts';

	let {
		i18n,
		status,
		nested = false,
		onPlay,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Today's Daily Trivia, as the server last said it. */
		status: Pick<DailyStatusStore, 'subscribe' | 'state'>;
		/** On the room's panel, as its other cards, rather than a card of its own over the plaza. */
		nested?: boolean;
		/** Opens the Daily Trivia's screen. */
		onPlay: () => void;
	} = $props();

	const id = $props.id();
	const cardState = $derived(fromStore(status));
	const card = $derived(cardState.current);
	const today = $derived(card.kind === 'today' ? card.status : undefined);
	const streak = $derived(today && streakLine(i18n, today.streak));
</script>

{#if today}
	<section class={{ card: true, nested }} aria-labelledby="{id}-title">
		<div class="head">
			<span class="today"><Icon name="calendar" /></span>
			<!-- Not a dynamic element, whose runtime would weigh on the entry. -->
			{#if nested}
				<h3 id="{id}-title" class="title">{dailyTitle(i18n, today.day)}</h3>
			{:else}
				<h2 id="{id}-title" class="title">{dailyTitle(i18n, today.day)}</h2>
			{/if}
		</div>
		{#if today.played}
			<div class="grid">
				<DailyGrid
					{i18n}
					mask={today.played.mask}
					count={DAILY_QUESTIONS}
					step={today.played.step}
					size={26}
				/>
			</div>
			<p class="played">{playedLine(i18n, today.played)}</p>
		{:else}
			<p class="body">{i18n.t('daily.cardBody', { count: DAILY_QUESTIONS })}</p>
		{/if}
		<!-- One button whatever it says, so that the focus comes back to it as the screen closes on a
		     play it started, which by then it opens the result of. -->
		<div class="foot">
			{#if !today.played && streak}
				<p class="streak">{streak}</p>
			{/if}
			<Button variant="secondary" onclick={onPlay}>
				{i18n.t(
					today.played === null
						? 'daily.cardStart'
						: isFinished(today)
							? 'daily.seeResult'
							: 'daily.resume',
				)}
			</Button>
		</div>
	</section>
{/if}

<style>
	/* A card, over the plaza under the ways into a room, opaque, so that no word sits on the
	   plaza's picture, and lifted over it. */
	.card {
		box-sizing: border-box;
		max-width: 560px;
		margin: var(--ui-space-2) auto 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
		box-shadow: var(--ui-lift-1);
	}

	/* On the room's panel, as its community card: the theme's words at 10% over the panel. */
	.card.nested {
		max-width: none;
		margin: var(--ui-space-2) 0 0;
		padding: var(--ui-space-3) var(--ui-space-4);
		background: rgb(var(--ui-text-rgb) / 10%);
		box-shadow: none;
	}

	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	/* The day's calendar, in the Daily Trivia's own accent. */
	.today {
		display: flex;
		flex: none;
		color: var(--ui-tip);
	}

	.title {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	p {
		margin: 0;
	}

	.body {
		margin-top: var(--ui-space-1);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* The grid to the start, as wide as its squares. */
	.grid {
		display: flex;
		margin-top: var(--ui-space-2);
	}

	.played {
		margin-top: var(--ui-space-2);
		font-weight: 700;
	}

	/* The streak beside the button, which keeps to the right, and under it where they don't fit. */
	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--ui-space-2) var(--ui-space-3);
		margin-top: var(--ui-space-2);
	}

	.streak {
		flex: 1 1 auto;
		font-weight: 700;
	}

	/* On a screen too short for the whole card on the room's panel, which would end the panel past
	   three quarters of it, as on a small phone, the panel leaves the plaza in view: the card there
	   is one row, its title and its button, which opens the rest on its screen. The title takes
	   what the button leaves, over two lines where it needs them, and the button goes under it
	   only where even that doesn't fit. */
	@media (max-height: 700px) {
		.nested {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: flex-end;
			gap: var(--ui-space-2) var(--ui-space-3);
			padding: var(--ui-space-2) var(--ui-space-2) var(--ui-space-2) var(--ui-space-4);
		}

		.nested .head {
			flex: 1 1 0;
			min-width: 7em;
		}

		.nested .body,
		.nested .grid,
		.nested .played,
		.nested .streak {
			display: none;
		}

		.nested .foot {
			margin-top: 0;
		}
	}
</style>
