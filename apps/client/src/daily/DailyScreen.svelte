<script module lang="ts">
	// The ask before leaving mid-question comes in this chunk too, for the frame to draw over itself.
	export { default as DailyLeave } from './DailyLeave.svelte';
</script>

<script lang="ts">
	// The Daily Trivia's screen, in the design system's look, inside the frame it opens in: its
	// start, the day's calendar, "How many can you get?", "5 questions, the same for everyone, once a
	// day.", the questions still to play, the streak, and "Play" at the foot; a play left halfway,
	// its grid with the questions still to play, how far it got, the streak, the player's stats, and
	// at the foot that the question left counts as wrong over "Continue"; each question; the whole
	// result, right after the play or as the screen opens on it again; that today's play is already
	// finished, where the server says so before today's status does; a day with none; and why a call
	// failed, with "Try again". On a phone, the main action keeps to the screen's foot, where a thumb
	// is; on a computer, everything sits together in the screen's middle. The focus goes back to the
	// option at the place it had as each question's options open, "Play" and "Continue" counting as
	// the first's, so that A answers five in a row. It tells the frame whether leaving now would cost
	// a question. No sounds, and nothing special in streamer mode. A chunk of its own, which the
	// entry never carries.
	import GameButton from '@partydita/game-kit/GameButton';
	import { placeFocus } from '@partydita/game-kit/placeFocus';
	import Theme from '@partydita/game-kit/Theme';
	import type { Session } from '@partydita/core';
	import { DAILY_QUESTIONS } from '@partydita/protocol';
	import { Chip, FailureNote, Icon, type I18n } from '@partydita/ui';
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

	const id = $props.id();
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
				<div class="view">
					<div class="push"></div>
					<div class="lead">
						<span class="today"><Icon name="calendar" /></span>
						<h3 class="big">{i18n.t('daily.howMany')}</h3>
						<p class="intro">{i18n.t('daily.intro', { count: DAILY_QUESTIONS })}</p>
						<DailyGrid {i18n} mask={0} count={DAILY_QUESTIONS} step={0} />
						{#if streak}
							<Chip text={streak} />
						{/if}
					</div>
					<div class="push"></div>
					<GameButton icon={PLAY} place="0" waiting={starting} onclick={() => play.play()}>
						{i18n.t('daily.play')}
					</GameButton>
				</div>
			{:else}
				{@const streak = streakLine(i18n, day.played.streak)}
				<div class="view">
					<div class="lead">
						<DailyGrid
							{i18n}
							mask={day.played.mask}
							count={DAILY_QUESTIONS}
							step={day.played.step}
							size={52}
						/>
						<p class="big">{unfinishedLine(i18n, day.played.hits)}</p>
						{#if streak}
							<Chip text={streak} />
						{/if}
					</div>
					<DailyStats {i18n} stats={day.stats} streak={day.played.streak} />
					<div class="push"></div>
					<p class="hint" id="{id}-hint">{i18n.t('daily.resumeHint')}</p>
					<GameButton
						icon={PLAY}
						place="0"
						waiting={starting}
						describedby="{id}-hint"
						onclick={() => play.play()}
					>
						{i18n.t('daily.resume')}
					</GameButton>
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
			<div class="middle">
				<FailureNote {i18n} note={shown.current.note} onRetry={() => play.retry()} />
			</div>
		{:else}
			<p class="note" role="status">{i18n.t('daily.loading')}</p>
		{/if}
	</div>
</Theme>

<style>
	p,
	h3 {
		margin: 0;
	}

	/* What the frame leaves under its head. */
	.daily {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
	}

	/* On a phone, the whole height, its pushes taking what's left, so that the main action keeps to
	   the foot; on a computer, as tall as it is, in the middle. */
	.view {
		display: flex;
		flex: 1 0 auto;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.push {
		flex: 1 0 0;
	}

	:global([data-layout='computer']) .view {
		flex: none;
		margin: auto 0;
	}

	:global([data-layout='computer']) .push {
		display: none;
	}

	.lead {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-3);
		text-align: center;
	}

	/* The day's calendar, in the Daily Trivia's own accent, on a disc of the surface tone, twice a
	   round button's size. */
	.today {
		display: grid;
		place-items: center;
		width: calc(2 * var(--ui-size-round));
		height: calc(2 * var(--ui-size-round));
		margin-bottom: var(--ui-space-1);
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-tip);
	}

	.today :global(svg) {
		width: calc(2 * var(--ui-size-icon));
		height: calc(2 * var(--ui-size-icon));
	}

	.big {
		font: var(--ui-text-title);
	}

	/* Its lines about as long as each other, where the browser can. */
	.intro {
		max-width: 20em;
		color: var(--ui-muted);
		text-wrap: balance;
	}

	.hint {
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}

	/* What it says alone, in the middle. */
	.note,
	.middle {
		margin: auto 0;
	}

	.note {
		color: var(--ui-muted);
		text-align: center;
	}
</style>
