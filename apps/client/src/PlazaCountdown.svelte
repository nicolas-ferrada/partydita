<script lang="ts">
	// A public room's countdown in the plaza, while the room counts down to start the game picked by
	// itself, in the place of the first-time tip over Play: "Zapping in 15 s", on the server's clock,
	// a chip over the plaza with its words in the primary, as the lobby's foot writes them, in digits
	// of one width, so that nothing moves as they count; over it, for a few seconds, who arrived while it
	// counts, "Beto arrived", out of its flow, so that nothing moves as it comes and goes; and its
	// last seconds big, in a disc a little over the screen's middle, 3, 2, 1, then "Go!" until the room
	// starts the game and the player is taken to its table, each second popping in but with less
	// motion. None of it takes a press. Screen readers hear the countdown once, as it comes, and who
	// arrived as they do: its seconds are a timer, which they read only when they reach it, and the
	// big seconds are for the eyes alone. Those are a chunk of their own (PlazaLastSeconds), asked for
	// as the room starts counting, well before they show, so that the first screen doesn't carry them;
	// where it doesn't come, the chip still counts to the end.
	import type { Component } from 'svelte';
	import { secondsLeft } from '@partydita/game-kit/countdown';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import { Icon, type I18n } from '@partydita/ui';
	import {
		countdownText,
		lastSecond,
		lastSecondText,
		type PublicCountdown,
	} from './publicCountdown';

	let {
		i18n,
		countdown,
	}: {
		i18n: I18n;
		/** The room's countdown while it counts, or none. */
		countdown: PublicCountdown | undefined;
	} = $props();

	// Read only while it counts, so that the clock is asked nothing otherwise.
	const time = serverNow({ now: () => countdown?.clock.now() ?? null });
	const seconds = $derived(countdown ? secondsLeft(countdown.startAt, time.now) : null);
	const last = $derived(lastSecond(seconds));
	const big = $derived(last === undefined ? undefined : lastSecondText(i18n, last));

	let LastSeconds = $state.raw<Component<{ last: number | 'go'; text: string | number }>>();
	$effect(() => {
		if (countdown === undefined || LastSeconds !== undefined) return;
		import('./PlazaLastSeconds.svelte').then(
			(module) => (LastSeconds = module.default),
			() => undefined,
		);
	});
</script>

<!-- There while it counts nothing, so that a screen reader hears the countdown as it comes. -->
<div class="countdown" role="status">
	{#if countdown && seconds !== null}
		{#if countdown.arrived !== undefined}
			<p class="arrived">{i18n.t('kit.arrived', { name: countdown.arrived })}</p>
		{/if}
		<p class="count" role="timer">
			<Icon name="clock" small />
			<span>{countdownText(i18n, countdown.game, seconds)}</span>
		</p>
	{/if}
</div>
{#if last !== undefined && big !== undefined && LastSeconds}
	<LastSeconds {last} text={big} />
{/if}

<style>
	/* In the tip's place: over Play, in the controls' column on a phone, which the plaza's camera keeps
	   the player above, and at a computer's Play's right edge. */
	.countdown {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}

	/* A chip over the plaza, as streamer mode's, a step over Play, as the tip's arrow keeps it. On a
	   phone, its words wrap within the bar's middle, clear of Emotes and "Hit it!" over its ends, as
	   a long game's name does on the narrowest phone. */
	.count {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		max-width: calc(100% - 2 * (var(--ui-size-round) + var(--ui-space-2)));
		min-height: var(--ui-size-float);
		margin: 0 0 var(--ui-size-tip-arrow);
		padding: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-float);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-primary);
		font: var(--ui-text-label);
		font-variant-numeric: tabular-nums;
		text-align: center;
		text-wrap: balance;
	}

	.count :global(svg) {
		flex: none;
	}

	/* Who arrived, over the countdown, smaller, a chip of the same look in the words' color, centered
	   over it on a phone and at its right edge on a computer, as Play is. */
	.arrived {
		position: absolute;
		bottom: calc(100% + var(--ui-space-1));
		left: 50%;
		box-sizing: border-box;
		margin: 0;
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-float);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-text);
		font: var(--ui-text-chip);
		white-space: nowrap;
		transform: translateX(-50%);
	}

	:global(html[data-layout='computer']) .count {
		max-width: none;
		white-space: nowrap;
	}

	:global(html[data-layout='computer']) .arrived {
		right: 0;
		left: auto;
		transform: none;
	}
</style>
