<script lang="ts">
	// A guest's phone: it waits with them, asks the question with its options to tap, says how it went
	// and where they stand, and ends with their place and the ten best. The questions show whole here
	// too, for whoever can't read the big screen from their table.
	import Confetti from '@partydita/game-kit/Confetti';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import CharacterFlat from '../CharacterFlat.svelte';
	import Backdrop from './Backdrop.svelte';
	import { choiceOf, isFor, mustSend, tapSender, type Tap } from './answer';
	import type { EventConnection } from './connection';
	import Exit, { isExit } from './Exit.svelte';
	import Figure from './Figure.svelte';
	import { characterOf, crowned } from './look';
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
	const send = tapSender(
		(action) => connection.act(action),
		(sent, after) => {
			if (tap === sent) tap = after;
		},
	);
	$effect(() => {
		if (mustSend($connection, tap)) send(tap);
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
	{@const character = characterOf(me.id)}
	{@const gathered = view.phase === 'lobby' || view.phase === 'over'}
	<Backdrop strung={gathered} plaza={view.phase === 'lobby'} />
	<main class={{ gathered }}>
		<!-- While they wait and at the end, they're in the middle of the screen instead. -->
		{#if !gathered}
			<header>
				<span class="face"><CharacterFlat {character} /></span>
				<span class="who">{me.name}</span>
				<span class="points">
					{me.points === 1
						? t('pointsOne', { points: me.points })
						: t('points', { points: me.points })}
				</span>
			</header>
		{/if}
		{#if $connection.status === 'reconnecting'}
			<p class="reconnecting" role="status">{t('reconnecting')}</p>
		{/if}

		{#if view.phase === 'lobby'}
			<section class="lobby">
				<p class="event">{view.title}</p>
				<div class="words">
					<h1>{t('in', { name: me.name })}</h1>
					<p>{t('inHow')}</p>
				</div>
				<div class="stander">
					<Figure {character} motion="idle" />
					<p class="tag" aria-hidden="true">{me.name}</p>
				</div>
			</section>
		{:else if view.phase === 'question' && view.question !== null}
			<section>
				<div class="count">
					<p>{t('question', { n: view.index + 1, total: view.total })}</p>
					{#if view.question.double}<strong class="double">{t('double')}</strong>{/if}
					<div class="time"><TimeLeft {t} {view} {now} /></div>
				</div>
				{#key view.index}
					<h1 class={['sign', { long: view.question.text.length > 90 }]}>{view.question.text}</h1>
				{/key}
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
					<div class="mood">
						<Figure
							{character}
							expression={won ? 'joy' : me.choice === null ? 'happy' : 'ko'}
							motion={won ? 'joy' : 'idle'}
						/>
					</div>
					<div>
						<h1>{won ? t('right') : me.choice === null ? t('none') : t('wrong')}</h1>
						{#if won && me.gained !== null}
							<p class="gained">{t('gained', { points: me.gained })}</p>
						{/if}
						{#if me.place !== null}
							<p class="place">{t('place', { place: me.place, players: view.players })}</p>
						{/if}
					</div>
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
				{#if !last}
					<p class="note">{view.hold ? t('nextHost') : t('nextSoon')}</p>
				{/if}
			</section>
		{:else if view.phase === 'over'}
			{@const best = me.place !== null && me.place <= 3}
			{#if best}<Confetti />{/if}
			<section class="end">
				<div class="winner">
					{#if me.place === 1}<div class="rays" aria-hidden="true"></div>{/if}
					<Figure
						character={me.place === 1 ? crowned(character) : character}
						expression={best ? 'joy' : 'happy'}
						motion={best ? 'joy' : 'idle'}
					/>
				</div>
				<h1>{me.place === 1 ? t('winner') : t('over')}</h1>
				{#if me.place !== null}
					<div class="mine">
						<p class="place">{t('finalPlace', { place: me.place, players: view.players })}</p>
						<p>
							{me.points === 1
								? t('pointsOne', { points: me.points })
								: t('points', { points: me.points })}
							· {t('rightCount', { right: me.right, total: view.total })}
						</p>
					</div>
				{/if}
				<div class="ranking">
					<h2>{t('ranking')}</h2>
					<Ranking {t} top={view.top} mine={me.id} />
				</div>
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
		gap: var(--ui-space-3);
		max-width: 520px;
		min-height: calc(100vh / var(--ui-scale));
		margin: 0 auto;
		padding: calc(var(--ui-space-3) + env(safe-area-inset-top)) var(--ui-space-4)
			calc(var(--ui-space-5) + env(safe-area-inset-bottom));
	}

	/* Under the string of lights, the winner's own light never past the screen's sides. */
	.gathered {
		overflow: hidden;
		padding-top: calc(76px + env(safe-area-inset-top));
	}

	header {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		padding: 5px 6px 5px 10px;
		border-radius: 24px;
		background: rgb(var(--ui-prop-ink-rgb) / 55%);
		font: var(--ui-text-label);
	}

	.face {
		flex: none;
		width: 30px;
		height: 34px;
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
		padding: 7px 13px;
		border-radius: 18px;
		background: var(--ui-primary);
		color: var(--ui-ink);
		font-variant-numeric: tabular-nums;
	}

	.reconnecting {
		padding: var(--ui-space-2) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		text-align: center;
	}

	section {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	h1 {
		font: var(--ui-text-title);
		overflow-wrap: anywhere;
	}

	h2 {
		font: var(--ui-text-heading);
	}

	.lobby,
	.end {
		align-items: center;
		text-align: center;
	}

	.lobby {
		justify-content: space-between;
	}

	.event {
		font: var(--ui-text-display);
		font-size: 36px;
		font-kerning: none;
		overflow-wrap: anywhere;
		text-shadow: 0 0.08em 0 rgb(var(--ui-prop-ink-rgb) / 75%);
		text-wrap: balance;
	}

	.words p {
		margin-top: var(--ui-space-2);
	}

	/* Standing on the plaza's ground, at the foot of the screen. */
	.stander {
		width: 156px;
		margin-bottom: var(--ui-space-1);
	}

	.tag {
		position: relative;
		display: inline-block;
		box-sizing: border-box;
		max-width: 100%;
		margin-top: -4px;
		padding: 3px 14px;
		overflow: hidden;
		border-radius: 16px;
		background: var(--ui-prop-ink);
		font: var(--ui-text-subheading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.count {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-height: 40px;
		padding-left: var(--ui-space-1);
		font: var(--ui-text-label);
	}

	/* The clock hangs over the sign's corner. */
	.time {
		--time-size: 58px;
		position: relative;
		z-index: 1;
		margin: 0 2px -20px auto;
	}

	.double {
		padding: 5px 11px;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
	}

	/* What's asked, on a sign as the big screen's. */
	.sign {
		padding: 18px 18px 20px;
		border-radius: 22px;
		background: var(--ui-prop-cream);
		box-shadow: 0 5px 0 rgb(var(--ui-prop-ink-rgb) / 50%);
		color: var(--ui-prop-ink);
		font-size: 23px;
		line-height: 1.2;
		animation: land 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	.long {
		font-size: 18px;
	}

	@keyframes land {
		from {
			transform: translateY(-14px) rotate(-1deg);
			opacity: 0;
		}
	}

	.question {
		font: var(--ui-text-subheading);
		overflow-wrap: anywhere;
	}

	.options {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-top: 2px;
	}

	.note {
		min-height: 22px;
		text-align: center;
	}

	/* How it went, with their character glad or knocked out by it. */
	.how {
		display: flex;
		align-items: center;
		gap: var(--ui-space-4);
		padding: var(--ui-space-4);
		border-radius: 24px;
		background: rgb(var(--ui-prop-ink-rgb) / 55%);
		box-shadow: 0 5px 0 rgb(var(--ui-prop-ink-rgb) / 50%);
		animation: land 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
	}

	.won {
		background: var(--ui-success);
		color: var(--ui-ink);
	}

	.mood {
		flex: none;
		width: 92px;
	}

	.gained {
		font: var(--ui-text-display);
		font-variant-numeric: tabular-nums;
	}

	.place {
		margin-top: var(--ui-space-1);
		font: var(--ui-text-subheading);
		text-wrap: balance;
	}

	.winner {
		position: relative;
		width: 150px;
		margin-top: var(--ui-space-3);
	}

	.rays {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 300px;
		height: 300px;
		margin: -150px 0 0 -150px;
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

	.end h1 {
		position: relative;
		font: var(--ui-text-display);
	}

	.mine {
		position: relative;
	}

	.mine .place {
		margin: 0 0 var(--ui-space-1);
		color: var(--ui-primary);
		font: var(--ui-text-heading);
	}

	.ranking {
		position: relative;
		align-self: stretch;
		box-sizing: border-box;
		padding: var(--ui-space-4) var(--ui-space-3);
		border-radius: 24px;
		background: rgb(var(--ui-prop-ink-rgb) / 55%);
		text-align: start;
	}

	.ranking h2 {
		margin-bottom: var(--ui-space-3);
		text-align: center;
	}

	@media (prefers-reduced-motion: reduce) {
		.sign,
		.how,
		.rays {
			animation: none;
		}
	}
</style>
