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
	// big seconds are for the eyes alone.
	import { secondsLeft } from '@partydita/game-kit/countdown';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import { Icon, type I18n } from '@partydita/ui';
	import { countdownText, lastSecond, type PublicCountdown } from './publicCountdown';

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
	const big = $derived(last === 'go' ? i18n.t('bar.go') : last);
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
{#if last !== undefined}
	<div class="last" aria-hidden="true">
		{#key last}
			<span class={{ big: true, go: last === 'go' }}>{big}</span>
		{/key}
	</div>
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

	/* Its last seconds over the whole screen, a little over its middle: the disc alone takes the
	   plaza's room, for those seconds alone, and no press. */
	.last {
		position: fixed;
		inset: 0 0 20% 0;
		display: grid;
		place-items: center;
		pointer-events: none;
	}

	/* Its own size, as a game's big countdown has: a disc on the surface tone, lifted, the seconds in
	   the primary, readable on the narrowest phone at a glance. */
	.big {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		width: 128px;
		height: 128px;
		border-radius: 50%;
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-primary);
		font: var(--ui-text-display);
		font-size: 72px;
		font-variant-numeric: tabular-nums;
		animation: pop 300ms cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
	}

	/* "Go!" in a size its words fit the disc at, in every language. */
	.go {
		font-size: 36px;
	}

	/* Each second pops in, from bigger and clear. */
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(1.4);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.big {
			animation: none;
		}
	}
</style>
