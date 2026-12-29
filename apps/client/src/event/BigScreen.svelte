<script lang="ts">
	// The big screen, for a TV or a projector: how to come in and who is there, each question with its
	// options and its time, the answer with how many chose each and the ten best, and the podium.
	// Everything is sized by the screen, so that it fills a laptop's and a projector's alike and reads
	// from the back of the room. It may move the event on too, with its own button, the space bar, the
	// arrow or a presenter's remote, for a host with no other phone at hand.
	import Confetti from '@partydita/game-kit/Confetti';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import { untrack } from 'svelte';
	import CharacterFlat from '../CharacterFlat.svelte';
	import { readable } from './address';
	import type { EventConnection } from './connection';
	import Exit, { isExit } from './Exit.svelte';
	import { createHosting, nextLabel } from './hosting.svelte';
	import { characterOf } from './look';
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

	// As many of the newest as the screen has room for, and how many more there are.
	const SHOWN = 48;
	const shown = $derived(people.slice(-SHOWN).reverse());

	// A long question takes smaller letters, so that it never pushes its options off the screen.
	const length = $derived(view?.question?.text.length ?? 0);
	const size = $derived(length > 110 ? 'long' : length > 60 ? 'middling' : 'short');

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
	<main>
		{#if view.phase === 'lobby'}
			<div class="lobby">
				<div class="way">
					<div class="qr"><QrCode {link} label={t('qr', { link })} /></div>
					<p class="scan">{t('scan')}</p>
					<p class="go">{t('orGo')} <strong>{readable(link)}</strong></p>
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
					<ul class={['people', { many: people.length > 18, crowd: people.length > 32 }]}>
						{#each shown as { id, name } (id)}
							<li>
								<span class="face"><CharacterFlat character={characterOf(id)} /></span>
								<span class="name">{name}</span>
							</li>
						{/each}
						{#if people.length > SHOWN}<li class="more">+{people.length - SHOWN}</li>{/if}
					</ul>
				</div>
			</div>
		{:else if (view.phase === 'question' || view.phase === 'reveal') && view.question !== null}
			<header>
				<p>{t('question', { n: view.index + 1, total: view.total })}</p>
				{#if view.question.double}<p class="double">{t('double')}</p>{/if}
				<p class="answered">
					{#if view.phase === 'question' && !reading}
						{t('answered', { count: $connection.answered, people: people.length })}
					{/if}
				</p>
			</header>
			{#if view.phase === 'question'}
				<h1 class={['question', size]}>{view.question.text}</h1>
				<div class="time"><TimeLeft {t} {view} {now} /></div>
				<ul class="options">
					{#each view.question.options as text, option (option)}
						<li>
							<OptionTile {t} place={option} {text} look={reading ? 'hidden' : 'open'} />
						</li>
					{/each}
				</ul>
			{:else}
				<div class="answer">
					<div class="side">
						<h1 class={['question', 'asked', size]}>{view.question.text}</h1>
						<ul class="options single">
							{#each view.question.options as text, option (option)}
								<li>
									<OptionTile
										{t}
										place={option}
										{text}
										look={option === view.reveal?.correct ? 'right' : 'other'}
										count={view.reveal?.counts[option] ?? 0}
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
			<Confetti count={220} />
			<h1 class="finish">{view.title}</h1>
			{#if view.top.length === 0}
				<p class="here">{t('nobody')}</p>
			{:else}
				<div class={['end', { alone: view.top.length <= 3 }]}>
					<ol class="podium">
						{#each podium as { id, name, points, place, at } (id)}
							<li class="step-{at}">
								<div class="figure"><CharacterFlat character={characterOf(id)} /></div>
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
						<div class="best"><Ranking {t} top={view.top.slice(3)} /></div>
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
		--tile-size: calc(var(--u) * 2.5);
		--time-size: calc(var(--u) * 2.6);
		--ranking-size: calc(var(--u) * 1.65);
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: calc(100vh / var(--ui-scale));
		overflow: hidden;
		padding: calc(var(--u) * 2.5) calc(var(--u) * 4) calc(var(--u) * 1.5);
		font-size: calc(var(--u) * 2);
		line-height: 1.25;
	}

	h1 {
		font-size: calc(var(--u) * 5);
		font-weight: 700;
		line-height: 1.1;
		overflow-wrap: anywhere;
		text-wrap: balance;
	}

	h2 {
		font-size: calc(var(--u) * 2.4);
	}

	.lobby {
		display: flex;
		flex: 1;
		align-items: center;
		gap: calc(var(--u) * 5);
		min-height: 0;
	}

	.way {
		flex: none;
		width: calc(var(--u) * 32);
		text-align: center;
	}

	.scan {
		margin-top: calc(var(--u) * 1.4);
		font-size: calc(var(--u) * 3);
		font-weight: 700;
	}

	.go {
		margin-top: calc(var(--u) * 0.4);
		color: var(--ui-muted);
	}

	.go strong {
		color: var(--ui-text);
		overflow-wrap: anywhere;
	}

	.who {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: calc(var(--u) * 1.8);
		min-width: 0;
		max-height: 100%;
	}

	.here {
		color: var(--ui-primary);
		font-size: calc(var(--u) * 2.6);
		font-weight: 700;
	}

	.people {
		display: flex;
		flex-wrap: wrap;
		gap: calc(var(--u) * 0.8);
		overflow: hidden;
		font-size: calc(var(--u) * 1.9);
	}

	.many {
		gap: calc(var(--u) * 0.5);
		font-size: calc(var(--u) * 1.3);
	}

	.crowd {
		font-size: calc(var(--u) * 1.1);
	}

	.people li {
		display: flex;
		align-items: center;
		gap: 0.4em;
		max-width: 100%;
		padding: 0.25em 0.8em 0.25em 0.5em;
		border-radius: 1em;
		background: var(--ui-surface);
		font-weight: 700;
		animation: arrive 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	.people .face {
		flex: none;
		width: 1.7em;
		height: 1.93em;
	}

	.people .more {
		padding-left: 0.8em;
		background: none;
	}

	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	@keyframes arrive {
		from {
			transform: scale(0.4);
			opacity: 0;
		}
	}

	header {
		display: flex;
		align-items: center;
		gap: calc(var(--u) * 1.6);
		min-height: calc(var(--u) * 3.6);
		color: var(--ui-muted);
		font-size: calc(var(--u) * 2.2);
	}

	.double {
		padding: 0.2em 0.8em;
		border-radius: 1em;
		background: var(--ui-tip);
		color: var(--ui-ink);
		font-weight: 700;
	}

	.answered {
		flex: 1;
		color: var(--ui-text);
		font-variant-numeric: tabular-nums;
		text-align: end;
	}

	.question {
		display: grid;
		flex: 1;
		align-content: center;
		min-height: 0;
		text-align: center;
	}

	.middling {
		font-size: calc(var(--u) * 4.2);
	}

	.long {
		font-size: calc(var(--u) * 3.4);
	}

	.time {
		margin: calc(var(--u) * 1.6) 0;
	}

	.options {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: calc(var(--u) * 1.8) calc(var(--u) * 2.2);
		margin-bottom: calc(var(--u) * 1.5);
	}

	.single {
		grid-template-columns: 1fr;
		gap: calc(var(--u) * 1.3);
		margin: 0;
	}

	.answer {
		--tile-size: calc(var(--u) * 1.75);
		--ranking-size: calc(var(--u) * 1.3);
		display: grid;
		flex: 1;
		grid-template-columns: 1.15fr 1fr;
		align-items: center;
		gap: calc(var(--u) * 4);
		min-height: 0;
	}

	.asked {
		margin-bottom: calc(var(--u) * 2.2);
		font-size: calc(var(--u) * 2.9);
		text-align: start;
	}

	.asked.long {
		font-size: calc(var(--u) * 2.3);
	}

	.best h2 {
		margin-bottom: calc(var(--u) * 1);
	}

	.finish {
		font-size: calc(var(--u) * 4);
		text-align: center;
	}

	.end {
		display: grid;
		flex: 1;
		grid-template-columns: 1.4fr 1fr;
		align-items: center;
		gap: calc(var(--u) * 4);
		min-height: 0;
	}

	.alone {
		grid-template-columns: 1fr;
		justify-items: center;
	}

	.podium {
		display: flex;
		align-items: flex-end;
		justify-content: center;
		gap: calc(var(--u) * 1.2);
		width: 100%;
	}

	.podium li {
		width: calc(var(--u) * 16);
		text-align: center;
	}

	.podium .figure {
		width: calc(var(--u) * 10);
		height: calc(var(--u) * 11.4);
		margin: 0 auto;
	}

	.podium .name {
		margin: calc(var(--u) * 0.6) 0;
		font-size: calc(var(--u) * 2.1);
		font-weight: 700;
	}

	.step {
		display: flex;
		flex-direction: column;
		justify-content: flex-start;
		padding-top: calc(var(--u) * 0.9);
		border-radius: calc(var(--u) * 1) calc(var(--u) * 1) 0 0;
		background: var(--ui-raised);
	}

	.step strong {
		font-size: calc(var(--u) * 3.6);
		line-height: 1;
	}

	.step span {
		font-size: calc(var(--u) * 1.7);
	}

	.step-0 .step {
		height: calc(var(--u) * 14);
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.step-1 .step {
		height: calc(var(--u) * 10);
	}

	.step-2 .step {
		height: calc(var(--u) * 7.5);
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
		.people li {
			animation: none;
		}
	}
</style>
