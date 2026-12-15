<script lang="ts">
	// What the plaza offers in a public room, in the place of the first-time tip over Play, its press
	// Play's (plazaJoin.ts). To a member, whom it sits at the room's table: while the room counts down
	// to start the game picked by itself, "Zapping in 15 s · Join", on the server's clock, in digits of
	// one width, so that nothing moves as they count, and over it, for a few seconds, who arrived
	// while it counts, "Beto arrived", out of its flow, so that nothing moves as it comes and goes;
	// and while a game runs, "Join the game". To the room's audience, whom it takes to watch the game
	// running: "Room full · Watch the game", or "Watch the game" alone where the room has a seat to
	// give. A chip over the plaza with its words in the primary, as the lobby's foot writes them.
	// Screen readers hear it once, as it comes, and who arrived as they do: its seconds are a timer,
	// which they read only when they reach it. A timer gives no button its words, so the countdown's
	// names it by its two parts.
	import { secondsLeft } from '@partydita/game-kit/countdown';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import { Icon, type I18n } from '@partydita/ui';
	import type { PlazaJoin } from './plazaJoin';
	import { countdownText } from './publicCountdown';

	let {
		i18n,
		join,
		onJoin,
	}: {
		i18n: I18n;
		/** What the chip offers, or nothing. */
		join: PlazaJoin | undefined;
		/** Its press: Play, which sits a member and takes the audience to watch. */
		onJoin: () => void;
	} = $props();

	const id = $props.id();
	const countdown = $derived(join?.kind === 'countdown' ? join.countdown : undefined);
	// Read only while it counts, so that the clock is asked nothing otherwise.
	const time = serverNow({ now: () => countdown?.clock.now() ?? null });
	const seconds = $derived(countdown ? secondsLeft(countdown.startAt, time.now) : null);
</script>

<!-- There while it offers nothing, so that a screen reader hears the chip as it comes. -->
<div class="join" role="status">
	{#if countdown && seconds !== null}
		{#if countdown.arrived !== undefined}
			<p class="arrived">{i18n.t('kit.arrived', { name: countdown.arrived })}</p>
		{/if}
		<button type="button" class="chip" aria-labelledby="{id}-count {id}-join" onclick={onJoin}>
			<Icon name="clock" small />
			<span>
				<span id="{id}-count" role="timer">{countdownText(i18n, countdown.game, seconds)}</span>
				<span id="{id}-join">· {i18n.t('bar.join')}</span>
			</span>
		</button>
	{:else if join?.kind === 'nextRound'}
		<button type="button" class="chip" onclick={onJoin}>
			<Icon name="play" small filled />
			<span>{i18n.t('bar.nextRound')}</span>
		</button>
	{:else if join?.kind === 'watch'}
		<button type="button" class="chip" onclick={onJoin}>
			<Icon name="eye" small />
			{#if join.full}
				<span>
					<span class="part">{i18n.t('bar.roomFull')}&nbsp;·</span>
					<span class="part">{i18n.t('audienceGame.watch')}</span>
				</span>
			{:else}
				<span>{i18n.t('audienceGame.watch')}</span>
			{/if}
		</button>
	{/if}
</div>

<style>
	/* In the tip's place: over Play, in the controls' column on a phone, which the plaza's camera keeps
	   the player above, and at a computer's Play's right edge. */
	.join {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
	}

	/* A chip over the plaza, as streamer mode's, a step over Play, as the tip's arrow keeps it. On a
	   phone, its words wrap within the bar's middle, clear of Emotes and "Hit it!" over its ends, as
	   a long game's name does on the narrowest phone. */
	.chip {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		max-width: calc(100% - 2 * (var(--ui-size-round) + var(--ui-space-2)));
		min-height: var(--ui-size-float);
		margin: 0 0 var(--ui-size-tip-arrow);
		padding: var(--ui-space-2) var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-float);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-primary);
		font: var(--ui-text-label);
		font-variant-numeric: tabular-nums;
		text-align: center;
		text-wrap: balance;
		cursor: pointer;
		pointer-events: auto;
		/* No double-tap zoom, so a tap sits the player at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.chip :global(svg) {
		flex: none;
	}

	/* Words that wrap between their two parts first, as why before what. */
	.part {
		display: inline-block;
	}

	.chip:active {
		transform: scale(0.97);
	}

	.chip:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible) {
		outline: none;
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

	:global(html[data-layout='computer']) .chip {
		max-width: none;
		white-space: nowrap;
	}

	:global(html[data-layout='computer']) .arrived {
		right: 0;
		left: auto;
		transform: none;
	}
</style>
