<script lang="ts">
	// The Daily Trivia's chip, at the top of the plaza where home couldn't come, on a phone and a
	// computer alike, in the room's chip's place, where a card covered too much of the plaza: its
	// calendar and "Daily Trivia", and once today's play is finished, a check, which screen readers
	// hear as "played today". It opens the Daily Trivia's screen as the card's button does, which shows
	// the rest. Nothing where the server has none. On the surface tone, lifted, a finger's height, as
	// what floats over the plaza.
	import { Icon, type I18n } from '@partydita/ui';
	import { fromStore } from 'svelte/store';
	import { isFinished, type DailyStatusStore } from './dailyStatus';

	let {
		i18n,
		status,
		open,
		onPlay,
	}: {
		i18n: Pick<I18n, 't'>;
		/** Today's Daily Trivia, as the server last said it. */
		status: Pick<DailyStatusStore, 'subscribe' | 'state'>;
		/** Whether the Daily Trivia's screen is open. */
		open: boolean;
		/** Opens the Daily Trivia's screen. */
		onPlay: () => void;
	} = $props();

	const chipState = $derived(fromStore(status));
	const chip = $derived(chipState.current);
	const today = $derived(chip.kind === 'today' ? chip.status : undefined);
	const done = $derived(today !== undefined && isFinished(today));
</script>

{#if today}
	<!-- Named by its words, and once played, by words that start with them, as a voice says it. -->
	<button
		type="button"
		class="daily-chip"
		aria-label={done ? i18n.t('daily.chipPlayed') : undefined}
		aria-haspopup="dialog"
		aria-expanded={open}
		onclick={onPlay}
	>
		<span class="today"><Icon name="calendar" small /></span>
		{i18n.t('daily.title')}
		{#if done}
			<span class="done"><Icon name="check" small /></span>
		{/if}
	</button>
{/if}

<style>
	.daily-chip {
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-2);
		height: var(--ui-size-float);
		margin: 0;
		padding: 0 var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-float);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-text);
		font: var(--ui-text-label);
		white-space: nowrap;
		cursor: pointer;
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* The day's calendar, in the Daily Trivia's own accent, as on its card. */
	.today {
		display: flex;
		color: var(--ui-tip);
	}

	/* Today's play finished, in the theme's success, as the right answers on its grid. */
	.done {
		display: flex;
		color: var(--ui-success);
	}

	.daily-chip:active {
		transform: scale(0.97);
	}

	.daily-chip:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .daily-chip:focus:not(:focus-visible) {
		outline: none;
	}
</style>
