<script module lang="ts">
	// The ask before leaving mid-question comes in this chunk too, for the frame to draw over itself.
	export { default as DailyLeave } from './DailyLeave.svelte';
</script>

<script lang="ts">
	// The Daily Trivia's screen, in the production client's look, inside the frame it opens in: its
	// start, "5 questions, the same for everyone, once a day.", the streak and "Play"; a play left
	// halfway, its grid with the questions still to play in grey, how far it got, the streak,
	// "Continue", that the question left counts as wrong, and the player's stats; each question; the
	// whole result, right after the play or as the screen opens on it again; that today's play is
	// already finished, where the server says so before today's status does; a day with none; and why
	// a call failed, with "Try again". The focus goes back to the option at the place it had as each
	// question's options open, "Play" and "Continue" counting as the first's, so that A answers five
	// in a row. It tells the frame whether leaving now would cost a question. No sounds, and nothing
	// special in streamer mode. A chunk of its own, which the entry never carries.
	import GameButton from '@partydita/game-kit/GameButton';
	import { placeFocus } from '@partydita/game-kit/placeFocus';
	import Theme from '@partydita/game-kit/Theme';
	import type { Session } from '@partydita/core';
	import { DAILY_QUESTIONS } from '@partydita/protocol';
	import { FailureNote, type I18n } from '@partydita/ui';
	import { onDestroy, onMount } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { Step } from '../maintenance';
	import { finishedOfResult, finishedOfStatus } from './dailyFinished';
	import DailyGrid from './DailyGrid.svelte';
	import { PLAY_ICON } from './dailyIcons';
	import { costsAQuestion, createDailyPlay, waitsOnServer } from './dailyPlay';
	import DailyQuestion from './DailyQuestion.svelte';
	import DailyResultView from './DailyResultView.svelte';
	import type { DailyShareWays } from './dailySharing';
	import DailyStats from './DailyStats.svelte';
	import type { DailyStatusStore } from './dailyStatus';
	import { streakLine, unfinishedLine } from './dailyTexts';

	let {
		i18n,
		session,
		status,
		share,
		onMaintenance,
		onTerms,
		onWaiting,
		onHeld,
	}: {
		i18n: I18n;
		/** The signed-in player's session, which plays with it. */
		session: Pick<Session, 'send' | 'renew'>;
		/** Today's Daily Trivia, which its card shows too. */
		status: DailyStatusStore;
		/** Where the day's page is, which a shared result links to, and the platform's ways to share it. */
		share: DailyShareWays;
		/** A step met the server's maintenance: its screen's "Try again" runs `step` again. */
		onMaintenance: (step: Step) => void;
		/** The server asked for the current terms, which "Before you play" asks the player for. */
		onTerms: () => void;
		/** Whether what it asked the server for is on its way, each time that changes. */
		onWaiting: (waiting: boolean) => void;
		/** Whether leaving now would cost a question, each time that changes. */
		onHeld: (held: boolean) => void;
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
		onTerms: () => onTerms(),
	});
	const shown = fromStore(play);
	onMount(() => play.open());
	onDestroy(() => play.stop());

	$effect(() => onWaiting(waitsOnServer(shown.current)));
	$effect(() => onHeld(costsAQuestion(shown.current)));

	// The options, and "Play" or "Continue", each marked by its place.
	const focus = placeFocus('data-place');
	const PLAY = { d: PLAY_ICON };
	// The day's end is counted on the device's own time.
	const deviceTime = () => Date.now();
</script>

<Theme>
	<div class="daily" onfocusin={(event) => focus.moved(event.target)}>
		{#if shown.current.kind === 'start'}
			{@const { status: day, starting } = shown.current}
			{#if day.played === null}
				{@const streak = streakLine(i18n, day.streak)}
				<div class="start">
					<p class="intro">{i18n.t('daily.intro', { count: DAILY_QUESTIONS })}</p>
					{#if streak}
						<p class="streak">{streak}</p>
					{/if}
					<div class="play">
						<GameButton icon={PLAY} place="0" waiting={starting} onclick={() => play.play()}>
							{i18n.t('daily.play')}
						</GameButton>
					</div>
				</div>
			{:else}
				{@const streak = streakLine(i18n, day.played.streak)}
				<div class="start">
					<DailyGrid {i18n} mask={day.played.mask} count={DAILY_QUESTIONS} step={day.played.step} />
					<p class="unfinished">{unfinishedLine(i18n, day.played.hits)}</p>
					{#if streak}
						<p class="streak">{streak}</p>
					{/if}
					<div class="play">
						<GameButton icon={PLAY} place="0" waiting={starting} onclick={() => play.play()}>
							{i18n.t('daily.resume')}
						</GameButton>
					</div>
					<p class="hint">{i18n.t('daily.resumeHint')}</p>
					<div class="stats">
						<DailyStats {i18n} stats={day.stats} streak={day.played.streak} />
					</div>
				</div>
			{/if}
		{:else if shown.current.kind === 'question'}
			<DailyQuestion
				{i18n}
				asking={shown.current}
				{clock}
				restore={focus.restore}
				onPick={(place) => play.pick(place)}
			/>
		{:else if shown.current.kind === 'result'}
			<DailyResultView
				{i18n}
				finished={finishedOfResult(shown.current.result)}
				now={deviceTime}
				{share}
			/>
		{:else if shown.current.kind === 'played'}
			<DailyResultView
				{i18n}
				finished={finishedOfStatus(shown.current.status)}
				now={deviceTime}
				{share}
			/>
		{:else if shown.current.kind === 'over'}
			<p class="note" role="status">{i18n.t('daily.alreadyPlayed')}</p>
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

	.intro,
	.hint {
		color: var(--kit-muted);
	}

	.intro {
		font-size: 16px;
	}

	.unfinished {
		font-size: 22px;
		font-weight: 900;
	}

	.streak {
		font-size: 17px;
		font-weight: 700;
	}

	.play,
	.stats {
		align-self: stretch;
		margin-top: 8px;
	}

	.stats {
		text-align: start;
	}

	.note {
		opacity: 0.85;
		text-align: center;
	}
</style>
