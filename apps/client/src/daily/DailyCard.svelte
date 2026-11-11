<script lang="ts">
	// The Daily Trivia's card, in the panel over the plaza, as the production client's: its icon and
	// "Daily Trivia #14", what it is, the player's streak where they have one, and "Play", which opens
	// its screen. Only while the server has one and today's play isn't finished; nothing otherwise.
	import { DAILY_QUESTIONS } from '@partydita/protocol';
	import { Button, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import { TODAY_ICON } from './dailyIcons';
	import { offersPlay, type DailyStatusStore } from './dailyStatus';
	import { dailyTitle, streakLine } from './dailyTexts';

	let {
		i18n,
		status,
		onPlay,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Today's Daily Trivia, as the server last said it. */
		status: Pick<DailyStatusStore, 'subscribe' | 'state'>;
		/** Opens the Daily Trivia's screen. */
		onPlay: () => void;
	} = $props();

	const id = $props.id();
	const cardState = $derived(fromStore(status));
	const card = $derived(cardState.current);
	const today = $derived(offersPlay(card) ? card.status : undefined);
	const streak = $derived(today && streakLine(i18n, today.streak));
</script>

{#if today}
	<section class="card" aria-labelledby="{id}-title">
		<div class="head">
			<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
				<path d={TODAY_ICON} />
			</svg>
			<h2 id="{id}-title">{dailyTitle(i18n, today.day)}</h2>
		</div>
		<p class="body">{i18n.t('daily.cardBody', { count: DAILY_QUESTIONS })}</p>
		<div class="foot">
			{#if streak}
				<p class="streak">{streak}</p>
			{/if}
			<Button onclick={onPlay}>{i18n.t('daily.play')}</Button>
		</div>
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

	h2 {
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
</style>
