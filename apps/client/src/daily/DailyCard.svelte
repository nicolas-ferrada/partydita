<script lang="ts">
	// The Daily Trivia's card, in the panel over the plaza, or on the room's panel among its other
	// cards, as the production client's home screen and lobby had it: its icon and
	// "Daily Trivia #14", then what it is, the player's streak where they have one, and "Play"; once
	// today's play is finished, the grid, "4/5 · 3,870 pts" and the streak, and "See my result"; and
	// for a play left halfway, the grid with the questions still to play in grey, "Not finished · 2 of
	// 5" and the streak, and "Continue". Each opens its screen. Nothing where the server has none.
	// On the room's panel, on a short screen, only its title and its button, in one row.
	import { DAILY_QUESTIONS } from '@partydita/protocol';
	import { Button, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import DailyGrid from './DailyGrid.svelte';
	import { TODAY_ICON } from './dailyIcons';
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
		/** On the room's panel, as its other cards, rather than a panel of its own over the plaza. */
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
			<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
				<path d={TODAY_ICON} />
			</svg>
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
			<div class="foot">
				<Button onclick={onPlay}>
					{i18n.t(isFinished(today) ? 'daily.seeResult' : 'daily.resume')}
				</Button>
			</div>
		{:else}
			<p class="body">{i18n.t('daily.cardBody', { count: DAILY_QUESTIONS })}</p>
			<div class="foot">
				{#if streak}
					<p class="streak">{streak}</p>
				{/if}
				<Button onclick={onPlay}>{i18n.t('daily.play')}</Button>
			</div>
		{/if}
	</section>
{/if}

<style>
	/* In the plaza's ink, under the ways into a room, as the panel over the plaza is. */
	.card {
		box-sizing: border-box;
		max-width: 560px;
		margin: 8px auto 0;
		padding: 12px 16px;
		border-radius: 16px;
		background: rgb(29 20 64 / 88%);
		color: #fff;
		filter: drop-shadow(0 2px 6px rgb(0 0 0 / 35%));
	}

	/* On the room's panel, as its community card: white at 10% over the panel's ink. */
	.card.nested {
		max-width: none;
		margin: 8px 0 0;
		padding: 10px 14px 12px;
		background: rgb(255 255 255 / 10%);
		filter: none;
	}

	.head {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	/* The production client's yellow. */
	svg {
		flex: none;
		fill: #ffd166;
	}

	.title {
		margin: 0;
		font-size: 1.0625rem;
		font-weight: 800;
	}

	p {
		margin: 0;
	}

	.body {
		margin-top: 4px;
		color: #b9aedc;
		font-size: 0.875rem;
	}

	/* The room's panel's own quiet line, as its community card's beside it. */
	.nested .body {
		color: rgb(255 255 255 / 80%);
	}

	/* The grid to the start, as wide as its squares. */
	.grid {
		display: flex;
		margin-top: 8px;
	}

	.played {
		margin-top: 6px;
		font-weight: 700;
	}

	/* The streak beside "Play", which keeps to the right, and under it where they don't fit. */
	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: 8px 12px;
		margin-top: 8px;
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
			gap: 6px 12px;
			padding: 6px 8px 6px 14px;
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
