<script lang="ts">
	// A guest's phone: it waits with them, asks the question with its options to tap, says how it went
	// and where they stand, and ends with their place and the ten best. The questions show whole here
	// too, for whoever can't read the big screen from their table.
	import Confetti from '@partydita/game-kit/Confetti';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import CharacterFlat from '../CharacterFlat.svelte';
	import { choiceOf, isFor, mustSend, sendTap, type Tap } from './answer';
	import type { EventConnection } from './connection';
	import Exit, { isExit } from './Exit.svelte';
	import { characterOf } from './look';
	import Message from './Message.svelte';
	import OptionTile, { type OptionLook } from './OptionTile.svelte';
	import Ranking from './Ranking.svelte';
	import type { EventTranslate } from './texts';
	import TimeLeft from './TimeLeft.svelte';
	import { isClosed, isReading } from './timing';

	let {
		t,
		connection,
		onRefused,
	}: {
		t: EventTranslate;
		connection: EventConnection;
		/** The event doesn't take this phone's token any more. */
		onRefused: () => void;
	} = $props();

	const time = serverNow({ now: () => connection.now() });
	const view = $derived($connection.view);
	const me = $derived($connection.me);
	let tap = $state.raw<Tap | null>(null);

	$effect(() => {
		if ($connection.status === 'refused') onRefused();
	});

	// A tap goes at once, and again once the connection is back if it was lost on the way.
	let sending = false;
	$effect(() => {
		const sent = tap;
		if (sending || !mustSend($connection, sent)) return;
		sending = true;
		void sendTap(sent, (action) => connection.act(action)).then((after) => {
			sending = false;
			if (tap === sent) tap = { ...after };
		});
	});

	const now = $derived(view?.phase === 'question' ? time.now : null);
	const reading = $derived(view !== null && isReading(view, now));
	const closed = $derived(view !== null && isClosed(view, now));
	const choice = $derived(view === null ? null : choiceOf(view, me, tap));

	function lookOf(option: number): OptionLook {
		if (reading) return 'hidden';
		if (choice === null) return closed ? 'dimmed' : 'open';
		return option === choice ? 'mine' : 'dimmed';
	}

	function pick(option: number): void {
		if (view === null || view.phase !== 'question' || reading || closed || choice !== null) return;
		tap = { index: view.index, opensAt: view.opensAt, choice: option, state: 'sending' };
	}

	/** On a computer, 1 to 4 and A to D pick by the option's letter. */
	function onkeydown(event: KeyboardEvent): void {
		if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
		const key = event.key.toLowerCase();
		const option = '1234'.includes(key) ? '1234'.indexOf(key) : 'abcd'.indexOf(key);
		if (key.length === 1 && option >= 0 && option < (view?.question?.options.length ?? 0)) {
			pick(option);
		}
	}

	/** What stands under the options: that it's in, or that the time is up. */
	const note = $derived.by(() => {
		if (view === null) return '';
		if (isFor(tap, view) && tap.state === 'late') return t('late');
		if (choice !== null) {
			return isFor(tap, view) && tap.state === 'sending' && me?.choice == null
				? t('sending')
				: `${t('sent')} ${t('sentHow')}`;
		}
		if (reading) return t('readIt');
		return closed ? t('noAnswerYet') : t('pick');
	});
	const last = $derived(view !== null && view.index === view.total - 1);
</script>

<svelte:window {onkeydown} />

{#if isExit($connection.status)}
	<Exit {t} exit={$connection.status} onBack={() => connection.reopen()} />
{:else if view === null || me === null}
	<Message title={t('loading')} />
{:else}
	<main>
		<header>
			<span class="face"><CharacterFlat character={characterOf(me.id)} /></span>
			<span class="who">{me.name}</span>
			{#if view.phase !== 'lobby'}
				<span class="points">
					{me.points === 1
						? t('pointsOne', { points: me.points })
						: t('points', { points: me.points })}
				</span>
			{/if}
		</header>
		{#if $connection.status === 'reconnecting'}
			<p class="reconnecting" role="status">{t('reconnecting')}</p>
		{/if}

		{#if view.phase === 'lobby'}
			<section class="middle">
				<p class="event">{view.title}</p>
				<div class="figure"><CharacterFlat character={characterOf(me.id)} /></div>
				<h1>{t('in', { name: me.name })}</h1>
				<p class="quiet">{t('inHow')}</p>
			</section>
		{:else if view.phase === 'question' && view.question !== null}
			<section>
				<p class="count">
					{t('question', { n: view.index + 1, total: view.total })}
					{#if view.question.double}<strong class="double">{t('double')}</strong>{/if}
				</p>
				<h1 class="question">{view.question.text}</h1>
				<TimeLeft {t} {view} {now} />
				<ul class="options">
					{#each view.question.options as text, option (option)}
						<li>
							<OptionTile
								{t}
								place={option}
								{text}
								look={lookOf(option)}
								onpick={() => pick(option)}
							/>
						</li>
					{/each}
				</ul>
				<p class="note" role="status">{note}</p>
			</section>
		{:else if view.phase === 'reveal' && view.question !== null && view.reveal !== null}
			{@const { correct } = view.reveal}
			{@const won = me.choice === correct}
			<section>
				<div class={['how', { won }]} role="status">
					<h1>{won ? t('right') : me.choice === null ? t('none') : t('wrong')}</h1>
					{#if won && me.gained !== null}
						<p class="gained">{t('gained', { points: me.gained })}</p>
					{/if}
				</div>
				<h2 class="question">{view.question.text}</h2>
				<OptionTile {t} place={correct} text={view.question.options[correct] ?? ''} look="right" />
				{#if me.choice !== null && !won}
					<OptionTile
						{t}
						place={me.choice}
						text={view.question.options[me.choice] ?? ''}
						look="wrong"
					/>
				{/if}
				{#if me.place !== null}
					<p class="place">{t('place', { place: me.place, players: view.players })}</p>
				{/if}
				{#if !last}
					<p class="note">{view.hold ? t('nextHost') : t('nextSoon')}</p>
				{/if}
			</section>
		{:else if view.phase === 'over'}
			{#if me.place !== null && me.place <= 3}<Confetti />{/if}
			<section class="end">
				<div class="figure"><CharacterFlat character={characterOf(me.id)} /></div>
				<h1>{me.place === 1 ? t('winner') : t('over')}</h1>
				{#if me.place !== null}
					<p class="place">{t('finalPlace', { place: me.place, players: view.players })}</p>
					<p class="quiet">{t('rightCount', { right: me.right, total: view.total })}</p>
				{/if}
				<h2>{t('ranking')}</h2>
				<div class="ranking"><Ranking {t} top={view.top} mine={me.id} /></div>
				<p class="quiet">{t('goneHow')}</p>
			</section>
		{/if}
	</main>
{/if}

<style>
	main {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
		max-width: 520px;
		min-height: calc(100vh / var(--ui-scale));
		margin: 0 auto;
		padding: calc(var(--ui-space-3) + env(safe-area-inset-top)) var(--ui-space-5)
			calc(var(--ui-space-5) + env(safe-area-inset-bottom));
	}

	header {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		font: var(--ui-text-button-small);
	}

	.face {
		flex: none;
		width: 28px;
		height: 32px;
	}

	.who {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.points {
		flex: none;
		padding: 6px 12px;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		font-variant-numeric: tabular-nums;
	}

	.reconnecting {
		padding: var(--ui-space-2) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-button-small);
		text-align: center;
	}

	section {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	.middle,
	.end {
		align-items: center;
		text-align: center;
	}

	.middle {
		justify-content: center;
	}

	.event {
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	.figure {
		width: 130px;
		height: 148px;
	}

	h1 {
		font: var(--ui-text-title);
		overflow-wrap: anywhere;
	}

	h2 {
		font: var(--ui-text-heading);
	}

	.quiet,
	.count {
		color: var(--ui-muted);
	}

	.count {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 28px;
	}

	.double {
		padding: 4px 10px;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
	}

	.question {
		font: var(--ui-text-heading);
		line-height: 1.25;
		overflow-wrap: anywhere;
	}

	.options {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	.note {
		min-height: 22px;
		color: var(--ui-muted);
		text-align: center;
	}

	.how {
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		text-align: center;
	}

	.won {
		background: var(--ui-success);
		color: var(--ui-ink);
	}

	.gained {
		font: var(--ui-text-title);
	}

	.place {
		font: var(--ui-text-subheading);
		text-align: center;
	}

	.ranking {
		align-self: stretch;
		text-align: start;
	}
</style>
