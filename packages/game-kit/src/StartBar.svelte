<script lang="ts">
	// A lobby's foot, always in sight, on a card of its own over the game's world: what the lobby
	// leads it with, as who's in the room, and "Start" for whoever may start the game, the screen's
	// main action, with why the room didn't start under it, or for everyone else who they wait for;
	// and over them, what the lobby opens in it, as the list of who's in the room. A control of the lobby that the focus
	// moves to scrolls clear of it, and a tap on what shows of one around its card goes to that
	// control. Where the lobby lets it, Enter and a controller's A press "Start"
	// too with nothing focused, as Play's do in the plaza, and on a computer it shows their hint
	// while the keyboard or a controller is in use. On a phone, "Start" sits in one row with what
	// leads it, as on a computer, its words on one line, and goes under it, across the card, only
	// where what leads it can't fit beside them whole, as with a long line under who's in the room; on
	// a computer, it sits at the card's end, as wide as a column beside the main one.
	// While a public room counts down to start the game by itself, the card says so for everyone at
	// its top, the seconds on the server's clock, in digits of one width, so that nothing moves as
	// they change; "Start" says "Start now", closer to its sides, so that its longer words still fit
	// beside who's in the room on a narrow phone, and nobody else reads who they wait for, since nobody
	// is. Over it, for a few seconds, who arrived while it counts, as the lobby tells it. Screen readers
	// hear the countdown once, as it comes, and who arrived as they do: its seconds are a timer,
	// which they read only when they reach it.
	import type { Snippet } from 'svelte';
	import { steadySeconds } from './countdown';
	import { keepFocusClear } from './focusClear';
	import GameButton from './GameButton.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import type { KitTranslate } from './texts';

	let {
		kit,
		mayStart,
		waiting,
		onstart,
		disabled = false,
		reason,
		claimStart,
		lead,
		above,
		next,
		arrived,
	}: {
		kit: KitTranslate;
		/** The player may start the game: the host, or in a public room, anyone seated in it. */
		mayStart: boolean;
		/** What everyone else reads in its place, who they wait for, or nothing. */
		waiting: string | undefined;
		onstart: () => void;
		/** "Start" can't be pressed now, as while it's on its way. */
		disabled?: boolean;
		/** Why the room didn't start, under "Start". */
		reason?: Snippet | undefined;
		/**
		 * Lets "Start" take Enter and a controller's A while nothing has the focus, until the function
		 * returned (the lobby's `claimStart`). Without it, they press only what has the focus.
		 */
		claimStart?: ((onStart: () => void) => () => void) | undefined;
		/** What leads the card, before "Start", as who's in the room. */
		lead?: Snippet | undefined;
		/** What the lobby opens in the card, over the rest, as the list of who's in the room. */
		above?: Snippet | undefined;
		/**
		 * The whole seconds left until the room starts the game by itself, on the server's clock, while
		 * it counts down to it, as a public room does.
		 */
		next?: number | undefined;
		/** Who arrived while it counts, by the name the room gives them, while the lobby says it. */
		arrived?: string | undefined;
	} = $props();

	// Only while "Start" shows and can be pressed.
	$effect(() => {
		if (!mayStart || disabled || claimStart === undefined) return;
		return claimStart(() => onstart());
	});
</script>

<div class="bar" {@attach keepFocusClear}>
	<div class="card">
		{@render above?.()}
		<!-- There while it counts nothing, so that a screen reader hears the countdown as it comes. -->
		<div class={['next', { counting: next !== undefined }]} role="status">
			{#if next !== undefined}
				{#if arrived !== undefined}
					<p class="arrived">{kit('kit.arrived', { name: arrived })}</p>
				{/if}
				<p class="count" role="timer">
					<Icon icon={ICONS.timer} size={18} />
					<span>{kit('kit.nextIn', { seconds: steadySeconds(next) })}</span>
				</p>
			{/if}
		</div>
		<div class={['row', { waits: !mayStart, counting: next !== undefined }]}>
			{#if lead}
				<div class="lead">{@render lead()}</div>
			{/if}
			<div class="column">
				{#if mayStart}
					<GameButton {disabled} onclick={onstart}>
						{kit(next === undefined ? 'kit.start' : 'kit.startNow')}
						{#if claimStart}
							<!-- For the eyes: a press, or Enter or A with nothing focused, start it alike. -->
							<span class="keys" aria-hidden="true">
								<kbd class="enter">{kit('bar.keyEnter')}</kbd>
								<kbd class="pad">{kit('bar.keyPad')}</kbd>
							</span>
						{/if}
					</GameButton>
					{@render reason?.()}
				{:else if waiting !== undefined && next === undefined}
					<p class="waiting">{waiting}</p>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	/* Stuck to the foot of what scrolls, over the lobby's end as it passes under it, a little off the
	   screen's foot, within its safe area. Where the place gives the lobby more height than it takes,
	   as the table does, it takes what's left over it, at the lobby's foot. Its clear edges around
	   its card take no press: a tap on what shows of the lobby there, passing under it, goes to
	   that. Scrolled to its end, the lobby leaves the bar its own place, so it covers nothing. */
	.bar {
		position: sticky;
		z-index: 1;
		bottom: 0;
		box-sizing: border-box;
		width: 100%;
		margin-top: auto;
		padding: var(--ui-space-3) 0 calc(var(--ui-space-3) + env(safe-area-inset-bottom));
		pointer-events: none;
	}

	/* Its card, deep enough that a bright control passing under it hardly shows through, and which
	   takes the presses on it. */
	.card {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		padding: var(--ui-space-3);
		border-radius: var(--ui-radius-card);
		background: var(--ui-foot);
		box-shadow: var(--ui-lift-2);
		pointer-events: auto;
	}

	/* Empty, it takes back the gap after it, so that the card lays out as if it weren't there. */
	.next:not(.counting) {
		margin-top: calc(-1 * var(--ui-space-3));
	}

	/* The countdown, across the card, in the primary, in digits of one width: its words wrap within
	   the card, as zoomed in, and never change their lines as the seconds change. */
	.count {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		margin: 0;
		color: var(--ui-primary);
		font: var(--ui-text-subheading);
		font-variant-numeric: tabular-nums;
		text-align: center;
	}

	/* Who arrived, over the countdown, in the words' color, smaller: the card grows up by its line
	   for those few seconds, so that "Start" stays under the thumb. */
	.arrived {
		margin: 0 0 var(--ui-space-1);
		color: var(--ui-text);
		font: var(--ui-text-chip);
		text-align: center;
	}

	/* What leads it and "Start" in one row, which breaks in two only where what leads it, as wide as
	   it is, doesn't fit beside "Start" at its narrowest, its words on one line: "Start" then spans
	   the card under it. In the row, what's left over goes half to each, so that what leads it shows
	   more of itself, as more faces, and a wider phone's "Start" is wider too. */
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.lead {
		display: flex;
		flex: 1 1 auto;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	/* Its own controls, always in sight, count their scroll area as far up as the padding that
	   keeps the focus clear of it goes (focusClear.ts), so that the focus on them scrolls nothing. */
	.bar :global(*) {
		scroll-margin-top: var(--focus-clear, 0px);
		scroll-margin-bottom: calc(-1 * var(--focus-clear, 0px));
	}

	.column {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
	}

	/* On a phone, "Start"'s words never break onto a second line, which would only make it taller
	   beside what leads it: where they don't fit beside it, "Start" goes under it, across the card.
	   While it counts, its longer words come closer to its sides, so that a narrow phone still fits
	   them beside who's in the room. */
	:global(html:not([data-layout='computer'])) .column > :global(.button) {
		white-space: nowrap;
	}

	:global(html:not([data-layout='computer'])) .counting .column > :global(.button) {
		padding-inline: var(--ui-space-3);
	}

	/* Who they wait for takes all that's left over, for its words to wrap in as few lines as they
	   can. */
	:global(html:not([data-layout='computer'])) .waits .lead {
		flex-grow: 0;
	}

	/* Where "Start" goes for those who may start, ringed in its color, so that everyone knows what
	   comes next: on a phone, up to three lines of it as tall as "Start". */
	.waiting {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: var(--ui-size-control);
		margin: 0;
		padding: 0 var(--ui-space-2);
		border-radius: var(--ui-radius-button);
		background: rgb(var(--ui-text-rgb) / 8%);
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-primary);
		font: var(--ui-text-label);
		text-align: center;
	}

	:global(html[data-layout='computer']) .bar {
		padding-bottom: var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .card {
		padding: var(--ui-space-3) var(--ui-space-3) var(--ui-space-3) var(--ui-space-5);
	}

	:global(html[data-layout='computer']) .row {
		flex-wrap: nowrap;
	}

	:global(html[data-layout='computer']) .lead {
		flex: 1;
	}

	:global(html[data-layout='computer']) .waiting {
		padding: var(--ui-space-3) var(--ui-space-4);
	}

	:global(html[data-layout='computer']) .column {
		flex: 0 1 auto;
		width: min(100%, var(--ui-size-aside));
		margin-left: auto;
	}

	/* A key's hint after "Start", as Play's: Enter's while the keyboard is in use and a controller's A
	   while one is, the controller's first, on a computer only; nothing while neither is, as after a
	   tap or a click. */
	.keys,
	.pad {
		display: none;
	}

	:global(html[data-layout='computer'][data-keys]) .keys,
	:global(html[data-layout='computer'][data-gamepad]) .keys {
		display: inline-flex;
		margin-inline-start: var(--ui-space-3);
	}

	:global(html[data-gamepad]) .pad {
		display: inline-flex;
	}

	:global(html[data-gamepad]) .enter {
		display: none;
	}

	kbd {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: var(--ui-size-key);
		height: var(--ui-size-key);
		padding: 0 var(--ui-space-2);
		border-radius: var(--ui-radius-key);
		background: var(--ui-key-on-primary);
		box-shadow: inset 0 calc(-1 * var(--ui-size-edge)) 0 var(--ui-key-on-primary);
		color: var(--ui-ink);
		font: var(--ui-text-key);
	}
</style>
