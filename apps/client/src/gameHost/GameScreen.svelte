<script lang="ts">
	// A game's screen at its table: the way back to the plaza, the button that opens the volume of its
	// sounds and, while the plaza draws, the eye that hides it, with a note when the plaza hid itself
	// for being too slow, over the stage the host mounts the game in. While anyone in the room streams,
	// the room's mark says it's live after the way back, and while anyone is in the room's audience,
	// the audience's counter says how many are in it before the sound's button. Where the buttons go
	// follows the plaza beside the game: over a phone's strip along the top, round, the way back at
	// its left and the sound and the eye at its right, the game taking the rest under it; at the
	// sides of the strip's slim band, round, the way back on one and the other two stacked on the
	// other; over the top of a computer's column at the left, the way back in words; and with no plaza
	// to show, in a row over the game, or on a computer in the game's header row, in the places its
	// header lends for them, the way back at its start and the rest at its end, with no row over the
	// game. On a phone, they're always round, named by their words for screen readers alone, and on a
	// computer the way back says its words. They're the same buttons wherever they go, moved rather
	// than drawn again, so that the focus stays on one as they move, and the game's place eases from
	// where it was as they change the room they take, never jumping. While the game's module loads,
	// it says so, and one that failed to load says why, with "Try again". It stays on the page, hidden
	// while the game isn't what the player looks at, so that the game stays mounted while they're
	// elsewhere. It tells whether the player types in the game, and while they type where the visible
	// part of the page is too short for it all, as on a phone turned sideways with its keyboard open,
	// its buttons step aside, and it says how far down the page that part starts, for the page to show
	// the game from there.
	import { watchVisible } from '@partydita/game-kit/keyboard';
	import { Button, Chip, Icon, IconButton, type I18n } from '@partydita/ui';
	import { tick, untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { MOVE_EASE, MOVE_MS } from '../move';
	import type { GameHost, HostState } from './host';

	/** Where the plaza is beside the game: a strip along its top, its band, a column at its left. */
	type Beside = 'wide' | 'band' | 'column';

	let {
		i18n,
		host,
		state: shows,
		shown,
		strip = null,
		inHeader = false,
		canHide,
		plazaHidden,
		tooSlow = false,
		live = false,
		audience = 0,
		muted,
		soundOpen,
		typing = $bindable(false),
		cramped = $bindable(null),
		onBack,
		onTogglePlaza,
		onSound,
	}: {
		i18n: I18n;
		/**
		 * Mounts the game in the stage, and loads it again on "Try again"; and lends it the places the
		 * game's header has for its buttons (`headerEnds`).
		 */
		host: Pick<GameHost, 'attach' | 'retry' | 'headerEnds'>;
		/** What the host shows now. */
		state: HostState;
		/** Whether the player looks at the game's table, where the game shows. */
		shown: boolean;
		/** The plaza beside the game, by its shape, whose buttons go over or beside it; or none. */
		strip?: Beside | null;
		/**
		 * Whether its buttons go in the game's header row, where the game's header lends places for
		 * them, rather than in a row of their own over the game: on a computer, with no plaza beside it.
		 */
		inHeader?: boolean;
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
		/** Whether the player types in a field of the game, which the device's keyboard writes in. */
		typing?: boolean;
		/**
		 * While the player types in the game where the visible part of the page is cramped, how far
		 * down the page that part starts, in CSS pixels; null otherwise.
		 */
		cramped?: number | null;
		onBack: () => void;
		onTogglePlaza: () => void;
		/** Opens the sound menu. */
		onSound: () => void;
	} = $props();

	// Over the plaza, the round buttons are lifted, as everything over it is.
	const over = $derived(strip === 'wide' || strip === 'column');

	// The places the game's header lends for its buttons, while the page puts them there, or null for
	// their own row, which goes meanwhile.
	const lent = $derived(fromStore(host.headerEnds.places));
	const places = $derived(lent.current);
	$effect(() => {
		const ends = host.headerEnds;
		ends.want(inHeader);
		return () => ends.want(false);
	});

	// What moves, as it's drawn: the way back; the room's mark and the audience's counter, while
	// either shows; and the sound and the eye. Their own row is their home.
	let home = $state<HTMLElement>();
	let back = $state<HTMLElement>();
	let chips = $state<HTMLElement>();
	let tools = $state<HTMLElement>();
	const part =
		(set: (element: HTMLElement | undefined) => void) =>
		(element: HTMLElement): (() => void) => {
			set(element);
			return () => set(undefined);
		};
	// Moved, not drawn again, into the header's places, the way back at the row's start and the rest
	// at its end, or back home, in their order there, as the places come and go, or a part is drawn
	// anew, as the mark as the room goes live. The same elements, so that a menu one of them opened
	// gives the focus back to it, and the one that had the focus, which a move takes away, gets it
	// back: at once in the header, and in their row once the screen shows it again, which it may do
	// only after this.
	$effect(() => {
		const parts = { home, back, chips, tools };
		const to = places;
		untrack(() => {
			if (!parts.home) return;
			const focused = document.activeElement;
			const start = to?.start ?? parts.home;
			const end = to?.end ?? parts.home;
			if (parts.back && parts.back.parentElement !== start) start.prepend(parts.back);
			if (parts.tools && parts.tools.parentElement !== end) end.append(parts.tools);
			if (
				parts.chips &&
				(parts.chips.parentElement !== end ||
					parts.chips.nextElementSibling !== (parts.tools ?? null))
			)
				end.insertBefore(parts.chips, parts.tools ?? null);
			if (!(focused instanceof HTMLElement) || focused === document.activeElement) return;
			const regain = (): void => {
				if (focused.isConnected && focused !== document.activeElement)
					focused.focus({ preventScroll: true });
			};
			regain();
			if (focused !== document.activeElement) void tick().then(regain);
		});
	});

	// Whether the player types in the game, and whether the screen is cramped meanwhile, as game-kit
	// tells it for the game's own frame, whatever game it is.
	const watch = (element: HTMLElement): (() => void) =>
		watchVisible(element, (visible) => {
			typing = visible.typing;
			cramped = visible.cramped ? visible.top : null;
		});

	// The game's place, where it started from as the buttons moved, and its move from there.
	let stage: HTMLElement | undefined;
	let from: number | undefined;
	let moving: Animation | undefined;
	const keep = (element: HTMLElement) => {
		stage = element;
		return () => {
			stage = undefined;
		};
	};
	// The plaza moves on the views' move, the screen's buttons with it, but as they go over it, beside
	// its band or into a row over the game, the room they take changes at once: the game's place eases
	// from where it was instead, on the same move, so that it never jumps. By its margin rather than a
	// transform, which would move whatever the game fixes to the screen, such as a field over the
	// phone's keyboard. Only while the screen shows: one that shows as the strip comes, as the player
	// sits at the table, had no place. With less motion, the plaza changes at once, and so does the
	// game's place.
	const topOf = (element: HTMLElement | undefined): number | undefined =>
		element?.getClientRects()[0]?.top;
	$effect.pre(() => {
		void strip;
		untrack(() => {
			from = topOf(stage);
		});
	});
	$effect(() => {
		void strip;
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

<div
	class={['screen', strip ?? 'full', { over, moved: places !== null, typing: cramped !== null }]}
	hidden={!shown}
>
	<div class="actions" {@attach part((element) => (home = element))}>
		<button
			type="button"
			class="back"
			onclick={onBack}
			{@attach part((element) => (back = element))}
		>
			<Icon name="back" />
			<span class="words">{i18n.t('table.back')}</span>
		</button>
		{#if live || audience > 0}
			<div class="chips" {@attach part((element) => (chips = element))}>
				{#if live}
					<span class="mark">
						<Chip text={i18n.t('live.chip')} label={i18n.t('live.roomLabel')} live />
					</span>
				{/if}
				{#if audience > 0}
					<span class="crowd">
						<Chip
							icon="eye"
							text={String(audience)}
							label={i18n.t('roomAudience.count', { count: audience })}
							inline={strip === 'band'}
						/>
					</span>
				{/if}
			</div>
		{/if}
		<div class="tools" {@attach part((element) => (tools = element))}>
			<IconButton
				icon={muted ? 'speakerOff' : 'speaker'}
				label={i18n.t('sound.title')}
				haspopup="dialog"
				expanded={soundOpen}
				floating={over}
				onclick={onSound}
			/>
			{#if canHide}
				<!-- The eye crossed out hides the plaza, and open shows it again. -->
				<IconButton
					icon={plazaHidden ? 'eye' : 'eyeOff'}
					label={i18n.t(plazaHidden ? 'table.showPlaza' : 'table.hidePlaza')}
					floating={over}
					onclick={onTogglePlaza}
				/>
			{/if}
		</div>
	</div>
	{#if canHide && plazaHidden && tooSlow}
		<p class="note" role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	{#if shows.kind === 'loading'}
		<p class="note" role="status">{i18n.t('game.loading')}</p>
	{:else if shows.kind === 'failed'}
		<div class="note failed" role="alert">
			<p>{i18n.t('game.loadFailed')}</p>
			<Button variant="secondary" onclick={host.retry}>{i18n.t('failure.retry')}</Button>
		</div>
	{/if}
	<div class="stage" {@attach keep} {@attach watch} {@attach host.attach}></div>
</div>

<style>
	/* As tall as the place the page gives it: its buttons along the top, or over the plaza, and the
	   game under them, taking the rest. */
	.screen {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
	}

	.screen[hidden] {
		display: none;
	}

	/* With no plaza to show, a row over the game, in line with the game's column where the page sets
	   its width (game-kit's --kit-column): the way back at its start, the sound and the eye at its
	   end, and the room's mark and the audience's counter between, the mark after the way back and the
	   counter before the sound. Moved into the game's header row, they leave it, which goes. */
	.actions {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		width: 100%;
		max-width: var(--kit-column, none);
		margin: 0 auto;
		padding: var(--ui-space-2) var(--ui-space-3);
	}

	:global(html[data-layout='computer']) .full .actions {
		padding: var(--ui-space-4) var(--ui-space-7) 0;
	}

	.chips {
		display: flex;
		flex: 1;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.crowd {
		margin-inline-start: auto;
	}

	.mark,
	.crowd {
		display: flex;
	}

	.tools {
		display: flex;
		gap: var(--ui-space-2);
		margin-inline-start: auto;
	}

	/* The way back: round, as the sound and the eye are, its words for screen readers alone; and on a
	   computer, its icon and its words, as tall. */
	.back {
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-muted);
		font: var(--ui-text-button);
		white-space: nowrap;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.words {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	:global(html[data-layout='computer']) .back {
		width: auto;
		padding: 0 var(--ui-space-4) 0 var(--ui-space-3);
		border-radius: var(--ui-radius-float);
		color: var(--ui-text);
	}

	:global(html[data-layout='computer']) .words {
		position: static;
		width: auto;
		height: auto;
		overflow: visible;
		clip: auto;
	}

	@media (hover: hover) {
		.back:hover {
			color: var(--ui-text);
		}
	}

	.back:active {
		transform: scale(0.94);
	}

	.back:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .back:focus:not(:focus-visible) {
		outline: none;
	}

	/* Over the plaza or beside its band, out of sight while the page says so (--over-actions), as
	   while the plaza grows to the whole screen for the round's moment. */
	.over .actions,
	.band .actions {
		opacity: var(--over-actions, 1);
	}

	/* Over the plaza, lifted, as everything over it is, and squarer on a computer, as the chips there:
	   along the top of a phone's strip, within the screen's safe area, in the gear's place across the
	   plaza, or of a computer's column (below). Taps between them go through to the plaza. */
	.over .actions {
		position: absolute;
		top: calc(var(--ui-size-inset-top) + env(safe-area-inset-top));
		left: calc(var(--ui-size-inset-top) + env(safe-area-inset-left));
		max-width: none;
		padding: 0;
		pointer-events: none;
	}

	.over .actions > * {
		pointer-events: auto;
	}

	.over .back {
		box-shadow: var(--ui-lift-1);
	}

	.wide .actions {
		right: calc(var(--ui-size-inset-top) + env(safe-area-inset-right));
		width: auto;
	}

	.over .chips {
		pointer-events: none;
	}

	/* Over a computer's column, as wide as it within a closer inset, which leaves the narrowest column
	   room for them all: the way back in its words, and the sound and the eye at the other end, with
	   the room's mark and the audience's counter under them. Where the words are longer than that,
	   as on a page zoomed in, they're cut short rather than leave the column. */
	.column .actions {
		top: calc(var(--ui-space-3) + env(safe-area-inset-top));
		left: calc(var(--ui-space-3) + env(safe-area-inset-left));
		display: grid;
		grid-template-areas:
			'back tools'
			'chips chips';
		grid-template-columns: minmax(0, max-content) max-content;
		justify-content: space-between;
		row-gap: var(--ui-space-3);
		width: calc(var(--ui-size-plaza-column) - 2 * var(--ui-space-3));
	}

	.column .back {
		grid-area: back;
		min-width: 0;
	}

	/* Closer to its edges than elsewhere, so that its words fit beside the sound and the eye. */
	:global(html[data-layout='computer']) .column .back {
		padding: 0 var(--ui-space-3) 0 var(--ui-space-2);
	}

	:global(html[data-layout='computer']) .column .words {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.column .chips {
		grid-area: chips;
	}

	.column .crowd {
		margin-inline-start: 0;
	}

	.column .tools {
		grid-area: tools;
	}

	/* Beside the band, from the screen's top and as tall as it: the way back on one side, the sound
	   and the eye stacked on the other, round. The audience's counter goes over the way back, as the
	   sound's side has no room left, and the room's mark hangs under it, from near the screen's edge
	   and as wide as its words need: "En vivo" goes a few pixels past the side, over the band's edge. */
	.band .actions {
		position: relative;
		justify-content: space-between;
		height: var(--band);
		padding: 0 var(--ui-space-2);
	}

	.band .chips {
		display: contents;
	}

	.band .tools {
		flex-direction: column;
		gap: var(--ui-space-1);
	}

	.band .mark {
		position: absolute;
		top: calc(50% + var(--ui-size-round) / 2 + var(--ui-space-1));
		left: var(--ui-space-1);
	}

	.band .crowd {
		position: absolute;
		top: var(--ui-space-1);
		left: var(--ui-space-2);
		max-width: calc(var(--band-side) - var(--ui-space-3));
	}

	/* Cramped while the player types, out of the game's way. */
	.typing .actions {
		display: none;
	}

	.moved .actions {
		display: none;
	}

	.note {
		margin: 0;
		padding: var(--ui-space-2) var(--ui-space-4);
		color: var(--ui-muted);
		font: var(--ui-text-body);
		text-align: center;
	}

	.failed {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--ui-space-3);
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
