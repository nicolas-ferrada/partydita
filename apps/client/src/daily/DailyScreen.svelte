<script lang="ts">
	// The Daily Trivia's screen, in the production client's look, inside the frame it opens in: its
	// start, "5 questions, the same for everyone, once a day.", the streak and "Play"; each question;
	// the result's head; a day with none; and why a call failed, with "Try again". The focus goes
	// back to the option at the place it had as each question's options open, "Play" counting as the
	// first's, so that A answers five in a row. No sounds, and nothing special in streamer mode. A
	// chunk of its own, which the entry never carries.
	import GameButton from '@partydita/game-kit/GameButton';
	import { placeFocus } from '@partydita/game-kit/placeFocus';
	import Theme from '@partydita/game-kit/Theme';
	import type { Session } from '@partydita/core';
	import { DAILY_QUESTIONS } from '@partydita/protocol';
	import { FailureNote, type I18n } from '@partydita/ui';
	import { onDestroy, onMount } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { Step } from '../maintenance';
	import { PLAY_ICON } from './dailyIcons';
	import { createDailyPlay, waitsOnServer } from './dailyPlay';
	import DailyQuestion from './DailyQuestion.svelte';
	import DailyResultHead from './DailyResultHead.svelte';
	import type { DailyStatusStore } from './dailyStatus';
	import { streakLine } from './dailyTexts';

	let {
		i18n,
		session,
		status,
		onMaintenance,
		onWaiting,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which plays with it. */
		session: Pick<Session, 'send' | 'renew'>;
		/** Today's Daily Trivia, which its card shows too. */
		status: DailyStatusStore;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** Whether what it asked the server for is on its way, each time that changes. */
		onWaiting: (waiting: boolean) => void;
	} = $props();

	// The device's clock, which the questions' times count on: one that never goes back.
	const clock = { now: () => performance.now() };
	const play = createDailyPlay({
		status: {
			get state() {
				return status.state;
			},
			ask: () => status.ask(),
			finished: (result) => status.finished(result),
			off: () => status.off(),
		},
		session: {
			send: (request) => session.send(request),
			renew: () => session.renew(),
		},
		lang: () => i18n.locale,
		timers: window,
		now: clock.now,
		onMaintenance: (step) => onMaintenance(step),
	});
	const shown = fromStore(play);
	onMount(() => play.open());
	onDestroy(() => play.stop());

	$effect(() => onWaiting(waitsOnServer(shown.current)));

	// The options and "Play", each marked by its place.
	const focus = placeFocus('data-place');
	const PLAY = { d: PLAY_ICON };
</script>

<Theme>
	<div class="daily" onfocusin={(event) => focus.moved(event.target)}>
		{#if shown.current.kind === 'start'}
			{@const streak = streakLine(i18n, shown.current.status.streak)}
			<div class="start">
				<p class="intro">{i18n.t('daily.intro', { count: DAILY_QUESTIONS })}</p>
				{#if streak}
					<p class="streak">{streak}</p>
				{/if}
				<div class="play">
					<GameButton
						icon={PLAY}
						place="0"
						waiting={shown.current.starting}
						onclick={() => play.play()}
					>
						{i18n.t('daily.play')}
					</GameButton>
				</div>
			</div>
		{:else if shown.current.kind === 'question'}
			<DailyQuestion
				{i18n}
				asking={shown.current}
				{clock}
				restore={focus.restore}
				onPick={(place) => play.pick(place)}
			/>
		{:else if shown.current.kind === 'result'}
			<DailyResultHead {i18n} result={shown.current.result} />
		{:else if shown.current.kind === 'off'}
			<p class="note" role="status">{i18n.t('daily.off')}</p>
		{:else if shown.current.kind === 'failed'}
			<FailureNote {i18n} note={shown.current.note} onRetry={() => play.retry()} />
		{:else}
			<p class="note" role="status">{i18n.t('daily.loading')}</p>
		{/if}
	</div>
</Theme>

<style>
	p {
		margin: 0;
	}

	.start {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		text-align: center;
	}

	.intro {
		color: var(--kit-muted);
		font-size: 16px;
	}

	.streak {
		font-size: 17px;
		font-weight: 700;
	}

	.play {
		align-self: stretch;
		margin-top: 8px;
	}

	.note {
		opacity: 0.85;
		text-align: center;
	}
</style>
