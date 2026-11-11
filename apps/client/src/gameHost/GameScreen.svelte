<script lang="ts">
	// A game's screen at its table: the way back to the plaza, the button that opens the volume of its
	// sounds and, while the plaza draws, the switch that hides it, with a note when the plaza hid
	// itself for being too slow, over the stage the host
	// mounts the game in, which takes the rest of the screen, under the strip or without one. On a
	// phone, its buttons are round, all in one line. While the strip is a slim band, they go round at
	// its sides, the way back on one and the other two stacked on the other, and the game's place moves
	// up with the strip, never jumping as they change. While anyone in the room streams, the room's
	// mark says it's live beside the way back, and under it in the band. While anyone is in the room's
	// audience, the audience's icon and how many are in it go before the sound's button, and in the
	// band, over the way back. While the game's
	// module loads, it says so, and one that failed to load says why, with "Try again". It stays on
	// the page, hidden while the game isn't what the player looks at, so that
	// the game stays mounted while they're elsewhere. While the player types in the game where the
	// visible part of the page is too short for it all, as on a phone turned sideways with its keyboard
	// open, its buttons step aside, and it says how far down the page that part starts, for the page to
	// show the game from there.
	import { watchVisible } from '@partydita/game-kit/keyboard';
	import { Button, LiveChip, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import AudienceIcon from '../AudienceIcon.svelte';
	import { MOVE_EASE, MOVE_MS } from '../move';
	import type { GameHost, HostState } from './host';

	let {
		i18n,
		host,
		state,
		shown,
		band = false,
		canHide,
		plazaHidden,
		tooSlow = false,
		live = false,
		audience = 0,
		muted,
		soundOpen,
		typing = $bindable(null),
		onBack,
		onTogglePlaza,
		onSound,
	}: {
		i18n: I18n;
		/** Mounts the game in the stage, and loads it again on "Try again". */
		host: Pick<GameHost, 'attach' | 'retry'>;
		/** What the host shows now. */
		state: HostState;
		/** Whether the player looks at the game's table, where the game shows. */
		shown: boolean;
		/** Whether the strip over it is the slim band, whose sides its buttons take. */
		band?: boolean;
		/** Whether there is a plaza to hide or show. */
		canHide: boolean;
		plazaHidden: boolean;
		/** Whether the plaza hid itself, too slow on this device, and hasn't been shown since. */
		tooSlow?: boolean;
		/** Whether anyone in the room streams, which makes it live. */
		live?: boolean;
		/** How many are in the room's audience now. */
		audience?: number;
		/** Whether the player turned the sound off, which the button shows. */
		muted: boolean;
		/** Whether the sound menu is open. */
		soundOpen: boolean;
		/**
		 * While the player types in the game where the visible part of the page is cramped, how far
		 * down the page that part starts, in CSS pixels; null otherwise.
		 */
		typing?: number | null;
		onBack: () => void;
		onTogglePlaza: () => void;
		/** Opens the sound menu. */
		onSound: () => void;
	} = $props();

	// On a phone, narrower than the 600 px where a tablet's layouts start, the way back and the plaza's
	// switch in words, with the speaker, take about the line's whole width, and the audience's count or
	// the LIVE mark beside them would wrap it to a second line, which the game would lose. Round, as in
	// the band, they all keep one line, from 320 px wide. From 600 px, the words fit with all of it.
	const phone = new MediaQuery('not all and (min-width: 600px)');
	const round = $derived(band || phone.current);

	// The screen is cramped while the player types in the game, as game-kit tells it for the game's own
	// frame, whatever game it is.
	const watch = (element: HTMLElement): (() => void) =>
		watchVisible(element, ({ cramped, top }) => {
			typing = cramped ? top : null;
		});

	// The game's place, where it started from as the band came or went, and its move from there.
	let stage: HTMLElement | undefined;
	let from: number | undefined;
	let moving: Animation | undefined;
	const keep = (element: HTMLElement) => {
		stage = element;
		return () => {
			stage = undefined;
		};
	};
	// The strip moves on the views' move, the screen's buttons with it, but as they go round or back,
	// the room they take changes at once: the game's place eases from where it was instead, on the
	// same move, so that it never jumps. By its margin rather than a transform, which would move
	// whatever the game fixes to the screen, such as a field over the phone's keyboard. Only while the
	// screen shows: one that shows as the band comes, as the player sits at the table, had no place.
	// With less motion, the strip changes at once, and so does the game's place.
	const topOf = (element: HTMLElement | undefined): number | undefined =>
		element?.getClientRects()[0]?.top;
	$effect.pre(() => {
		void band;
		untrack(() => {
			from = topOf(stage);
		});
	});
	$effect(() => {
		void band;
		untrack(() => {
			// Where it goes, without a move under way, which it takes over from where that had it.
			moving?.cancel();
			// Measured only with somewhere to move from: as the screen mounts, a measure would hold the
			// page to lay it out at once.
			if (!stage || from === undefined) return;
			const to = topOf(stage);
			if (to === undefined) return;
			const off = from - to;
			if (Math.abs(off) < 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
				return;
			moving = stage.animate([{ marginTop: `${off}px` }, { marginTop: '0px' }], {
				duration: MOVE_MS,
				easing: MOVE_EASE,
			});
		});
	});
</script>

<div class={{ screen: true, band, round, typing: typing !== null }} hidden={!shown}>
	<div class="actions">
		<!-- The same buttons round, so that the focus stays on one as they change, and named by the same
		     words, there for screen readers alone. -->
		<div class="lead">
			<div class="back">
				<Button quiet onclick={onBack}>
					<span class="label">{i18n.t('table.back')}</span>
					{#if round}
						<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
					{/if}
				</Button>
			</div>
			{#if live}
				<span class="mark">
					<LiveChip text={i18n.t('live.chip')} label={i18n.t('live.roomLabel')} />
				</span>
			{/if}
		</div>
		<div class="end">
			{#if audience > 0}
				<span class="crowd">
					<AudienceIcon size={20} />
					<span aria-hidden="true">{audience}</span>
					<span class="hidden">{i18n.t('roomAudience.count', { count: audience })}</span>
				</span>
			{/if}
			<button
				type="button"
				class="sound"
				aria-label={i18n.t('sound.title')}
				aria-haspopup="dialog"
				aria-expanded={soundOpen}
				onclick={onSound}
			>
				<!-- A speaker, with its waves, or crossed out while the sound is off. -->
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path class="speaker" d="M3 9h4l5-4v14l-5-4H3z" />
					{#if muted}
						<path d="M16 9l5 6M21 9l-5 6" />
					{:else}
						<path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
					{/if}
				</svg>
			</button>
			{#if canHide}
				<div class="toggle">
					<Button quiet onclick={onTogglePlaza}>
						<span class="label">{i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}</span>
						{#if round}
							<!-- An eye crossed out hides the plaza, and an eye shows it again. -->
							<svg viewBox="0 0 24 24" aria-hidden="true">
								<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
								<circle cx="12" cy="12" r="3" />
								{#if !plazaHidden}
									<path d="M4 4l16 16" />
								{/if}
							</svg>
						{/if}
					</Button>
				</div>
			{/if}
		</div>
	</div>
	{#if canHide && plazaHidden && tooSlow}
		<p class="note" role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	{#if state.kind === 'loading'}
		<p class="note" role="status">{i18n.t('game.loading')}</p>
	{:else if state.kind === 'failed'}
		<div class="note failed" role="alert">
			<p>{i18n.t('game.loadFailed')}</p>
			<Button onclick={host.retry}>{i18n.t('failure.retry')}</Button>
		</div>
	{/if}
	<div class="stage" {@attach keep} {@attach watch} {@attach host.attach}></div>
</div>

<style>
	/* As tall as what the strip leaves, or the whole screen without one: its actions along the top,
	   and the game under them, taking the rest. */
	.screen {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
	}

	.screen[hidden] {
		display: none;
	}

	/* In line with the game's column where the page sets its width (game-kit's --kit-column), as a
	   table centered on a wide screen does. */
	.actions {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px;
		width: 100%;
		max-width: var(--kit-column, none);
		margin: 0 auto;
		padding: 8px 12px;
	}

	/* The way back, and the room's mark beside it while it's live. */
	.lead {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.mark {
		display: flex;
	}

	.end {
		display: flex;
		gap: 8px;
		margin-inline-start: auto;
	}

	/* Cramped while the player types, out of the game's way. */
	.typing .actions {
		display: none;
	}

	/* Beside the band, from the screen's top and as tall as it: the way back on one side, the sound
	   and the plaza's switch stacked on the other, round, and named for screen readers alone. */
	.band .actions {
		flex-wrap: nowrap;
		align-items: center;
		height: var(--band);
		padding: 0 8px;
	}

	.band .end {
		flex-direction: column;
		gap: 4px;
	}

	/* In the band, the room's mark hangs under the way back, which stays where it was, from near the
	   screen's edge and as wide as its words need: "En vivo" goes a few pixels past the side, over
	   the band's edge. */
	.band .lead {
		position: relative;
	}

	.band .mark {
		position: absolute;
		top: calc(100% + 4px);
		left: -4px;
	}

	/* Round, in the band and on a phone: finger-sized rings, as the speaker is, their words for screen
	   readers alone. */
	.round .back :global(button),
	.round .toggle :global(button) {
		display: grid;
		place-items: center;
		width: 44px;
		padding: 0;
	}

	/* How many are in the room's audience: its icon and the number, muted, as the production client's
	   game bar shows them. In the band, the sound's side has no room left, so it goes over the way
	   back, on the other side, as narrow as that side. */
	.crowd {
		display: flex;
		flex: none;
		align-items: center;
		gap: 4px;
		font-weight: 700;
		opacity: 0.75;
	}

	.band .actions {
		position: relative;
	}

	.band .crowd {
		position: absolute;
		top: 4px;
		left: 8px;
		max-width: calc(var(--band-side) - 12px);
		font-size: 0.875rem;
	}

	.band .crowd :global(svg) {
		width: 18px;
		height: 18px;
	}

	.hidden,
	.round .label {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	/* A speaker in a ring, finger-sized, as the bar's gear is. */
	.sound {
		display: grid;
		flex: none;
		place-items: center;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 2px solid currentColor;
		border-radius: 50%;
		background: transparent;
		color: inherit;
		cursor: pointer;
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	svg {
		width: 24px;
		height: 24px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.sound .speaker {
		fill: currentColor;
	}

	@media (hover: hover) {
		.sound:hover {
			background: rgb(127 127 127 / 20%);
		}
	}

	.sound:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 3px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .sound:focus:not(:focus-visible) {
		outline: none;
	}

	.note {
		margin: 0;
		padding: 8px 16px;
		text-align: center;
		opacity: 0.8;
	}

	.failed {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 12px;
		opacity: 1;
	}

	.failed p {
		margin: 0;
	}

	/* The game draws in its own element, which fills the stage, and scrolls there where it's longer. */
	.stage {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow: auto;
	}

	.stage > :global(.game) {
		flex: 1;
		min-height: 0;
	}
</style>
