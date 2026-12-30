<script lang="ts">
	// The big screen, for a TV or a projector: how to come in and who is there, standing in the plaza,
	// each question on its sign with its options and its time, the answer with how many chose each and
	// the ten best, and the podium.
	// Everything is sized by the screen, so that it fills a laptop's and a projector's alike and reads
	// from the back of the room. It may move the event on too, with its own button, the space bar, the
	// arrow or a presenter's remote, for a host with no other phone at hand.
	import Confetti from '@partydita/game-kit/Confetti';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import { untrack } from 'svelte';
	import { readable } from './address';
	import Backdrop from './Backdrop.svelte';
	import type { EventConnection } from './connection';
	import Crowd from './Crowd.svelte';
	import Exit, { isExit } from './Exit.svelte';
	import Figure from './Figure.svelte';
	import { createHosting, nextLabel } from './hosting.svelte';
	import { characterOf, crowdSize, crowned } from './look';
	import Message from './Message.svelte';
	import OptionTile from './OptionTile.svelte';
	import QrCode from './QrCode.svelte';
	import Ranking from './Ranking.svelte';
	import { pageSounds } from './sounds';
	import type { EventTranslate } from './texts';
	import TimeLeft from './TimeLeft.svelte';
	import { isReading, secondsLeft } from './timing';

	let {
		t,
		connection,
		link,
		onChange,
	}: {
		t: EventTranslate;
		connection: EventConnection;
		/** The guests' link. */
		link: string;
		/** Changes what this screen is for. */
		onChange: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const hosting = createHosting(connection);
	const play = pageSounds();
	const time = serverNow({ now: () => connection.now() });
	const view = $derived($connection.view);
	const people = $derived($connection.people);
	const now = $derived(view?.phase === 'question' ? time.now : null);
	const reading = $derived(view !== null && isReading(view, now));
	const label = $derived(view === null ? null : nextLabel(view));

	// A long question takes smaller letters, so that it never pushes its options off the screen.
	const length = $derived(view?.question?.text.length ?? 0);
	const size = $derived(length > 110 ? 'long' : length > 60 ? 'middling' : 'short');

	const answers = $derived(view?.reveal?.counts.reduce((sum, count) => sum + count, 0) ?? 0);

	// So do options of many words.
	const wordy = $derived(view?.question?.options.some((text) => text.length > 32) ?? false);

	/** The podium's three as they stand on it: the second, the first and the third. */
	const podium = $derived(
		[1, 0, 2].flatMap((at) => {
			const one = view?.top[at];
			return one ? [{ ...one, at }] : [];
		}),
	);

	const seconds = $derived(view === null || reading ? null : secondsLeft(view, now));
	$effect(() => {
		if (view?.phase === 'question' && seconds !== null && seconds > 0 && seconds <= 5) {
			untrack(() => play('tick'));
		}
	});
	const phase = $derived(view?.phase);
	let before: typeof phase;
	$effect(() => {
		// Only as it happens: a screen opened later joins in silence.
		if (before !== undefined && before !== phase) {
			if (phase === 'reveal') play('reveal');
			if (phase === 'over') play('gameWin');
		}
		before = phase;
	});

	const NEXT_KEYS: readonly string[] = [' ', 'Enter', 'ArrowRight', 'PageDown'];
	function onkeydown(event: KeyboardEvent): void {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		// A button with the focus takes its own press.
		if (event.target instanceof Element && event.target.closest('button, a')) return;
		if (!NEXT_KEYS.includes(event.key) || view === null || label === null) return;
		event.preventDefault();
		hosting.next(view);
	}

	const root = document.documentElement;
	const canFill = typeof root.requestFullscreen === 'function';
	let full = $state(document.fullscreenElement !== null);
	const fill = (): void => {
		root.requestFullscreen().catch(() => undefined);
	};
</script>

<svelte:window {onkeydown} />
<svelte:document onfullscreenchange={() => (full = document.fullscreenElement !== null)} />

{#if isExit($connection.status)}
	<Exit {t} exit={$connection.status} onBack={() => connection.reopen()} />
{:else if view === null}
	<Message title={t('loading')} />
{:else}
	<Backdrop
		wide
		plaza={view.phase === 'lobby' || view.phase === 'over'}
		rows={view.phase === 'lobby' ? crowdSize(people.length).rows : 1}
	/>
	<main>
		{#if view.phase === 'lobby'}
			<div class="lobby">
				<div class="way">
					<div class="ticket">
						<QrCode {link} label={t('qr', { link })} />
						<p class="scan">{t('scan')}</p>
						<p class="go">{t('orGo')} <strong>{readable(link)}</strong></p>
					</div>
				</div>
				<div class="who">
					<h1>{view.title}</h1>
					<p class="here" role="status">
						{people.length === 0
							? t('waiting')
							: people.length === 1
								? t('hereOne', { count: people.length })
								: t('here', { count: people.length })}
					</p>
					<div class="crowd"><Crowd {people} /></div>
				</div>
			</div>
		{:else if (view.phase === 'question' || view.phase === 'reveal') && view.question !== null}
			<header>
				<p class="pill">{t('question', { n: view.index + 1, total: view.total })}</p>
				{#if view.question.double}<p class="pill double">{t('double')}</p>{/if}
				{#if view.phase === 'question' && !reading}
					<p class="pill answered">
						{t('answered', { count: $connection.answered, people: people.length })}
					</p>
				{/if}
			</header>
			{#if view.phase === 'question'}
				<div class="sign">
					<h1 class={['question', size]}>{view.question.text}</h1>
					<div class="time"><TimeLeft {t} {view} {now} /></div>
				</div>
				<ul class={['options', { wordy }]}>
					{#each view.question.options as text, option (option)}
						<li>
							<OptionTile {t} place={option} {text} look={reading ? 'hidden' : 'open'} />
						</li>
					{/each}
				</ul>
			{:else}
				<div class="answer">
					<div class="side">
						<div class="sign asked"><h1 class={['question', size]}>{view.question.text}</h1></div>
						<ul class="options single">
							{#each view.question.options as text, option (option)}
								{@const count = view.reveal?.counts[option] ?? 0}
								<li>
									<OptionTile
										{t}
										place={option}
										{text}
										look={option === view.reveal?.correct ? 'right' : 'other'}
										{count}
										share={answers === 0 ? 0 : count / answers}
									/>
								</li>
							{/each}
						</ul>
					</div>
					<div class="best">
						<h2>{t('ranking')}</h2>
						<Ranking {t} top={view.top} />
					</div>
				</div>
			{/if}
		{:else if view.phase === 'over'}
			<Confetti count={260} />
			<h1 class="finish">{view.title}</h1>
			{#if view.top.length === 0}
				<p class="here">{t('nobody')}</p>
			{:else}
				<div class={['end', { alone: view.top.length <= 3 }]}>
					<ol class="podium">
						{#each podium as { id, name, points, place, at } (id)}
							<li class="step-{at}">
								{#if at === 0}<div class="rays" aria-hidden="true"></div>{/if}
								<div class="stander">
									<Figure
										character={at === 0 ? crowned(characterOf(id)) : characterOf(id)}
										expression="joy"
										motion="joy"
										beat={at}
									/>
								</div>
								<p class="name">{name}</p>
								<div class="step">
									<strong>{place}</strong>
									<span>
										{points === 1 ? t('pointsOne', { points }) : t('points', { points })}
									</span>
								</div>
							</li>
						{/each}
					</ol>
					{#if view.top.length > 3}
						<div class="rest"><Ranking {t} top={view.top.slice(3)} /></div>
					{/if}
				</div>
			{/if}
		{/if}

		<footer>
			<button type="button" onclick={onChange}>{t('change')}</button>
			<p role="status">
				{#if $connection.status === 'reconnecting'}
					{t('reconnecting')}
				{:else if hosting.note}
					{t(hosting.note)}
				{/if}
			</p>
			{#if canFill && !full}
				<button type="button" onclick={fill}>{t('fullScreen')}</button>
			{/if}
			{#if label !== null}
				<button
					type="button"
					class="next"
					aria-busy={hosting.moving}
					onclick={() => hosting.next(view)}>{t(label)}</button
				>
			{/if}
		</footer>
	</main>
{/if}

<style>
	/* One unit is a hundredth of a 16:9 screen's width, or of the one that fits in a screen of
	   another shape: every size here is in it. */
	main {
		--u: calc(min(1vw, 1.7778vh) / var(--ui-scale));
		--tile-size: calc(var(--u) * 2.7);
		--time-size: calc(var(--u) * 9);
		--ranking-size: calc(var(--u) * 1.6);
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: calc(100vh / var(--ui-scale));
		overflow: hidden;
		padding: calc(var(--u) * 2) calc(var(--u) * 4) calc(var(--u) * 1);
		font-size: calc(var(--u) * 2);
		line-height: 1.25;
	}

	h1,
	h2 {
		font-family: var(--event-font);
		font-weight: 600;
		line-height: 1.1;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	h2 {
		font-size: calc(var(--u) * 2.5);
	}

	/* The event's own name, in letters thick as a fair's sign. */
	.who h1,
	.finish {
		font-size: calc(var(--u) * 6);
		line-height: 1;
		font-kerning: none;
		text-shadow: 0 0.07em 0 rgb(var(--ui-prop-ink-rgb) / 75%);
	}

	.lobby {
		display: flex;
		flex: 1;
		align-items: stretch;
		gap: calc(var(--u) * 4);
		min-height: 0;
	}

	.way {
		display: flex;
		flex: none;
		flex-direction: column;
		justify-content: center;
		width: calc(var(--u) * 31);
		padding-top: calc(var(--u) * 4.6);
		text-align: center;
	}

	.ticket {
		padding: calc(var(--u) * 0.6) calc(var(--u) * 0.6) calc(var(--u) * 1.6);
		border-radius: calc(var(--u) * 2.6);
		background: var(--ui-qr-light);
		box-shadow:
			0 calc(var(--u) * 0.7) 0 rgb(var(--ui-prop-ink-rgb) / 55%),
			0 0 calc(var(--u) * 7) rgb(var(--ui-primary-rgb) / 22%);
		color: var(--ui-qr-dark);
	}

	.scan {
		font: 600 calc(var(--u) * 2.9) / 1.1 var(--event-font);
	}

	.go {
		margin-top: calc(var(--u) * 0.7);
		font-size: calc(var(--u) * 1.6);
	}

	.go strong {
		display: block;
		font: 600 calc(var(--u) * 2) / 1.2 var(--event-font);
		overflow-wrap: anywhere;
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		min-width: 0;
		padding-top: calc(var(--u) * 5.4);
		text-align: center;
	}

	.here {
		margin-top: calc(var(--u) * 1.6);
		padding: 0.25em 1em;
		border-radius: 2em;
		background: var(--ui-primary);
		color: var(--ui-ink);
		font: 600 calc(var(--u) * 2.3) / 1.2 var(--event-font);
		font-variant-numeric: tabular-nums;
	}

	.crowd {
		display: flex;
		flex: 1;
		align-items: flex-end;
		width: 100%;
		min-height: 0;
		font-size: calc(var(--u) * 1.25);
	}

	header {
		display: flex;
		align-items: center;
		gap: calc(var(--u) * 1.2);
		min-height: calc(var(--u) * 4);
	}

	.pill {
		padding: 0.25em 0.9em;
		border-radius: 2em;
		background: var(--ui-prop-ink);
		font: 600 calc(var(--u) * 2.1) / 1.3 var(--event-font);
		font-variant-numeric: tabular-nums;
	}

	.double {
		background: var(--ui-tip);
		color: var(--ui-ink);
	}

	.answered {
		margin-left: auto;
	}

	/* What's asked, on a sign as light as paper, so that it reads from the back of the room. */
	.sign {
		position: relative;
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		min-height: 0;
		margin-top: calc(var(--u) * 1.4);
		padding: calc(var(--u) * 1.5) calc(var(--u) * 4) calc(var(--u) * 4.5);
		border-radius: calc(var(--u) * 2.6);
		background: var(--ui-prop-cream);
		box-shadow: 0 calc(var(--u) * 0.8) 0 rgb(var(--ui-prop-ink-rgb) / 55%);
		color: var(--ui-prop-ink);
		text-align: center;
		animation: land 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	@keyframes land {
		from {
			transform: translateY(calc(var(--u) * -3)) rotate(-1.2deg);
			opacity: 0;
		}
	}

	.question {
		font-size: calc(var(--u) * 4.9);
	}

	.middling {
		font-size: calc(var(--u) * 3.9);
	}

	.long {
		font-size: calc(var(--u) * 3);
	}

	/* The clock, over the sign's foot. */
	.time {
		position: absolute;
		z-index: 1;
		bottom: calc(var(--time-size) * -0.55);
		left: 50%;
		margin-left: calc(var(--time-size) * -0.5);
	}

	.options {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: calc(var(--u) * 1.6) calc(var(--u) * 2);
		margin: calc(var(--u) * 6) 0 calc(var(--u) * 1);
	}

	.wordy {
		--tile-size: calc(var(--u) * 2.1);
	}

	.single {
		grid-template-columns: 1fr;
		gap: calc(var(--u) * 1.3);
		margin: calc(var(--u) * 2.6) 0 0;
	}

	.answer {
		--tile-size: calc(var(--u) * 1.85);
		--ranking-size: calc(var(--u) * 1.38);
		--ranking-pad: 0.1em;
		display: grid;
		flex: 1;
		grid-template-columns: 1.15fr 1fr;
		align-items: center;
		gap: calc(var(--u) * 3.6);
		min-height: 0;
	}

	.asked {
		margin: 0;
		padding: calc(var(--u) * 1.6) calc(var(--u) * 2);
	}

	.asked .question {
		font-size: calc(var(--u) * 2.8);
	}

	.asked .long {
		font-size: calc(var(--u) * 2.1);
	}

	.best {
		padding: calc(var(--u) * 1.3) calc(var(--u) * 1.6) calc(var(--u) * 1.6);
		border-radius: calc(var(--u) * 2.6);
		background: rgb(var(--ui-prop-ink-rgb) / 55%);
	}

	.best h2 {
		margin-bottom: calc(var(--u) * 0.8);
		color: var(--ui-primary);
		text-align: center;
	}

	.finish {
		padding-top: calc(var(--u) * 4.6);
		font-size: calc(var(--u) * 4.6);
		text-align: center;
	}

	.end {
		display: grid;
		flex: 1;
		grid-template-columns: 1.45fr 1fr;
		align-items: end;
		gap: calc(var(--u) * 4);
		min-height: 0;
	}

	.alone {
		grid-template-columns: 1fr;
		justify-items: center;
	}

	.rest {
		align-self: center;
	}

	.podium {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		width: 100%;
	}

	/* The third comes up first, and the winner last. */
	.podium li {
		position: relative;
		width: calc(var(--u) * 16.5);
		text-align: center;
		animation: rise 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) backwards;
	}

	.podium .step-0 {
		z-index: 1;
		animation-delay: 1.1s;
	}

	.podium .step-1 {
		animation-delay: 0.6s;
	}

	.podium .step-2 {
		animation-delay: 0.1s;
	}

	@keyframes rise {
		from {
			transform: translateY(calc(var(--u) * 12));
			opacity: 0;
		}
	}

	.stander {
		position: relative;
		width: calc(var(--u) * 10.5);
		margin: 0 auto;
	}

	.step-0 .stander {
		width: calc(var(--u) * 12.5);
	}

	/* The light behind the winner, turning slowly and fading out around. */
	.rays {
		position: absolute;
		top: calc(var(--u) * -9);
		left: 50%;
		width: calc(var(--u) * 32);
		height: calc(var(--u) * 32);
		margin-left: calc(var(--u) * -16);
		background: repeating-conic-gradient(
			rgb(var(--ui-primary-rgb) / 42%) 0deg 12deg,
			rgb(var(--ui-primary-rgb) / 0%) 12deg 30deg
		);
		-webkit-mask-image: radial-gradient(closest-side, black 20%, transparent);
		mask-image: radial-gradient(closest-side, black 20%, transparent);
		animation: turn 40s linear infinite;
	}

	@keyframes turn {
		to {
			transform: rotate(360deg);
		}
	}

	.podium .name {
		position: relative;
		display: inline-block;
		box-sizing: border-box;
		max-width: 96%;
		margin: calc(var(--u) * -0.3) 0 calc(var(--u) * 0.8);
		padding: 0.1em 0.7em;
		overflow: hidden;
		border-radius: 2em;
		background: var(--ui-prop-ink);
		font: 600 calc(var(--u) * 2.1) / 1.35 var(--event-font);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.step {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: calc(var(--u) * 1.1);
		border-radius: calc(var(--u) * 1.4) calc(var(--u) * 1.4) 0 0;
		box-shadow: inset 0 calc(var(--u) * 0.5) 0 rgb(var(--ui-text-rgb) / 38%);
		color: var(--ui-ink);
	}

	.step strong {
		font: 600 calc(var(--u) * 4.4) / 1 var(--event-font);
	}

	.step span {
		font-weight: 700;
		font-size: calc(var(--u) * 1.7);
	}

	.step-0 .step {
		height: calc(var(--u) * 15);
		background: var(--ui-primary);
	}

	.step-1 .step {
		height: calc(var(--u) * 11);
		background: var(--ui-muted);
	}

	.step-2 .step {
		height: calc(var(--u) * 8.4);
		background: var(--ui-accent-orange);
	}

	footer {
		position: relative;
		z-index: 4;
		display: flex;
		align-items: center;
		gap: calc(var(--u) * 1);
		min-height: 40px;
	}

	footer p {
		flex: 1;
		font-size: calc(var(--u) * 1.6);
		font-weight: 700;
		text-align: center;
	}

	/* The host's own, small under what everyone looks at. */
	button {
		flex: none;
		min-height: 40px;
		padding: 0 16px;
		border: 0;
		border-radius: 12px;
		background: none;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		cursor: pointer;
	}

	.next {
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-button-small);
	}

	button[aria-busy='true'] {
		cursor: progress;
	}

	@media (hover: hover) {
		button:hover {
			color: var(--ui-text);
			filter: brightness(1.08);
		}
	}

	button:focus-visible,
	:global(html[data-gamepad]) button:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.sign,
		.podium li,
		.rays {
			animation: none;
		}
	}
</style>
