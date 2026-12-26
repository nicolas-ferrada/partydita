<script lang="ts">
	// A game's screen at its table: the way back to the plaza, the button that opens the volume of its
	// sounds and, while the plaza draws, the eye that hides it, with a note when the plaza hid itself
	// for being too slow, over the stage the host mounts the game in. While anyone in the room streams,
	// the room's mark says it's live after the way back, and while anyone is in the room's audience,
	// the audience's counter says how many are in it before the sound's button, and while the game is
	// the night's final, its mark, "Final · ×2", in the primary's yellow, after the room's, but beside
	// the strip's slim band, for screen readers alone. For one of the room's
	// members, the gestures and quick phrases' button comes before the sound's, but beside the strip's
	// slim band, which has room for two buttons on a side, and which shows while the game needs the
	// screen's height or the player types: there it waits for the strip to grow back. Where the buttons go
	// follows the plaza beside the game: over a phone's strip along the top, round, the way back at
	// its left and the sound and the eye at its right, the game taking the rest under it; at the
	// sides of the strip's slim band, round, the way back on one and the other two stacked on the
	// other; at the sides of the game itself, the same way but for the eye, on a phone turned
	// sideways, where the game has the screen to itself; over the top of a computer's column at the
	// left, the way back in words; and with no plaza to show, in a row over the game, on a computer
	// where they'd be over the column, so that the eye stays under the pointer that hides or shows the
	// plaza. On a phone, they're always round, named
	// by their words for screen readers alone, and on a computer the way back says its words. They're
	// the same buttons wherever they go, so that the focus stays on one as they move, and the game's
	// place eases from where it was as they change the room they take, never jumping. While the
	// player only watches the game, a chip at the top of the game's place says so, under the buttons
	// wherever they go, and, where the room seats them at its next round, that they play then; it goes
	// as the room seats them, and screen readers hear it once, as it comes. While the
	// game's module loads, it says so, and shows the shape of a game's screen where that lasts, where
	// the game then fades in, mounted only then, so that a field it focuses as it mounts takes the
	// focus; and one that failed to load says why, with "Try again", or, where a newer build took its
	// module away, that a new version is ready, with the platform's relaunch. It stays on the page,
	// hidden while the game isn't what the player looks at, so that the game stays mounted while
	// they're elsewhere. It tells whether the player types in the game, and while they type where the
	// visible part of the page is tight, as on a phone with its keyboard open, how far down the page
	// that part starts, for the page to show the game from there; and its buttons step aside as the
	// page says so, or where that part is too short for them.
	import type { Platform, WaitLook } from '@partydita/core';
	import { watchVisible } from '@partydita/game-kit/keyboard';
	import { Button, Chip, fadeIn, Icon, IconButton, Wait, zoomOf, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { MOVE_EASE, MOVE_MS } from '../move';
	import GameShape from './GameShape.svelte';
	import type { GameHost, HostState } from './host';

	/** Where the plaza is beside the game: a strip along its top, its band, a column at its left. */
	type Beside = 'wide' | 'band' | 'column';

	let {
		i18n,
		host,
		// Read as `hosted`: `state` would stand for the rune.
		state: hosted,
		shown,
		strip = null,
		alone = false,
		canHide,
		plazaHidden,
		tooSlow = false,
		live = false,
		audience = 0,
		final = false,
		watching = false,
		nextRound = false,
		muted,
		soundOpen,
		typing = $bindable(false),
		tight = $bindable(null),
		aside = false,
		onBack,
		onTogglePlaza,
		onSound,
		moments,
		relaunch,
	}: {
		i18n: I18n;
		/** Mounts the game in the stage, and loads it again on "Try again". */
		host: Pick<GameHost, 'attach' | 'retry'>;
		/** What the host shows now. */
		state: HostState;
		/** Whether the player looks at the game's table, where the game shows. */
		shown: boolean;
		/** The plaza beside the game, by its shape, whose buttons go over or beside it; or none. */
		strip?: Beside | null;
		/**
		 * Whether the game has the screen to itself, on a phone turned sideways, with the buttons at its
		 * sides.
		 */
		alone?: boolean;
		/** Whether there is a plaza to hide or show. */
		canHide: boolean;
		plazaHidden: boolean;
		/** Whether the plaza hid itself, too slow on this device, and hasn't been shown since. */
		tooSlow?: boolean;
		/** Whether anyone in the room streams, which makes it live. */
		live?: boolean;
		/** How many are in the room's audience now. */
		audience?: number;
		/** Whether the game is the night's final, whose points count double. */
		final?: boolean;
		/** Whether the player only watches the game, until the room seats them. */
		watching?: boolean;
		/** Whether the room seats the player who watches at the game's next round. */
		nextRound?: boolean;
		/** Whether the player turned the sound off, which the button shows. */
		muted: boolean;
		/** Whether the sound menu is open. */
		soundOpen: boolean;
		/** Whether the player types in a field of the game, which the device's keyboard writes in. */
		typing?: boolean;
		/**
		 * While the player types in the game where the visible part of the page is tight, or cramped for a
		 * game alone on the screen, how far down the page that part starts, in CSS pixels; null otherwise.
		 */
		tight?: number | null;
		/** The buttons step aside while the player types, as the plaza beside the game does. */
		aside?: boolean;
		onBack: () => void;
		onTogglePlaza: () => void;
		/** Opens the sound menu. */
		onSound: () => void;
		/**
		 * The gestures and quick phrases' button, where the player may make them: whether their sheet
		 * is open, and what opens it. None where they may not, as from the room's audience.
		 */
		moments?: { readonly open: boolean; readonly onOpen: () => void } | undefined;
		/** The platform's way to leave this version for the newer one. */
		relaunch: Platform['relaunch'];
	} = $props();

	const leave = (): void => {
		if (relaunch.available) relaunch.run(i18n.t);
	};

	// Over the plaza, the round buttons are lifted, as everything over it is.
	const over = $derived(strip === 'wide' || strip === 'column');

	// At the sides of the strip's band, or of a game that has the screen to itself, there's room for a
	// button's width alone.
	const slim = $derived(strip === 'band' || alone);

	// Whether the player types in the game, and whether the screen is tight or cramped meanwhile, as
	// game-kit tells it for the game's own frame, whatever game it is. At the sides of a game that has
	// the screen to itself, the buttons take none of its height, so they stay until it's cramped.
	let cramped = $state(false);
	const watch = (element: HTMLElement): (() => void) =>
		watchVisible(element, (visible) => {
			typing = visible.typing;
			cramped = visible.cramped;
			tight = (alone ? visible.cramped : visible.tight) ? visible.top : null;
		});

	// Whether the game's place waits for the shape of its screen to go, which stays a least time once
	// it showed, while the game's module came. Meanwhile the host has no stage to mount the game in,
	// which it's given once the place shows it (below).
	let held = $state(untrack(() => hosted.kind === 'loading'));
	// As the shape goes, the game fades in where it stood.
	const reveal = (look: WaitLook): void => {
		const was = held;
		held = look !== 'over';
		if (was && !held && stage) fadeIn(stage);
	};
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
	// game's place. Its top, read off the screen, in its own pixels, which its margin moves by.
	const topOf = (element: HTMLElement | undefined): number | undefined => {
		const top = element?.getClientRects()[0]?.top;
		return element && top !== undefined ? top / zoomOf(element) : undefined;
	};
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
	class={['screen', strip ?? (alone ? 'alone' : 'full'), { over, slim, typing: cramped || aside }]}
	hidden={!shown}
>
	<div class="actions">
		<button type="button" class="back" onclick={onBack}>
			<Icon name="back" />
			<span class="words">{i18n.t('table.back')}</span>
		</button>
		{#if live || final || audience > 0}
			<div class="chips">
				{#if live}
					<span class="mark">
						<Chip text={i18n.t('live.chip')} label={i18n.t('live.roomLabel')} live />
					</span>
				{/if}
				{#if final}
					<span class={['final', { unseen: slim }]}>
						<Chip text={i18n.t('night.final')} label={i18n.t('night.finalLabel')} primary />
					</span>
				{/if}
				{#if audience > 0}
					<span class="crowd">
						<Chip
							icon="eye"
							text={String(audience)}
							label={i18n.t('roomAudience.count', { count: audience })}
							inline={slim}
						/>
					</span>
				{/if}
			</div>
		{/if}
		<div class="tools">
			{#if moments && strip !== 'band'}
				<IconButton
					icon="smile"
					label={i18n.t('moments.short')}
					haspopup="dialog"
					expanded={moments.open}
					floating={over}
					onclick={moments.onOpen}
				/>
			{/if}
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
	<!-- There while the player plays too, so that screen readers hear the chip once, as it comes. -->
	<div class="watching" role="status">
		{#if watching}
			<p class="watch">
				<Icon name="eye" small />
				{#if nextRound}
					<span>
						<span class="part">{i18n.t('table.watching')}&nbsp;·</span>
						<span class="part">{i18n.t('table.watchingNext')}</span>
					</span>
				{:else}
					<span>{i18n.t('table.watching')}</span>
				{/if}
			</p>
		{/if}
	</div>
	{#if canHide && plazaHidden && tooSlow}
		<p class="note" role="status">{i18n.t('plaza.tooSlow')}</p>
	{/if}
	<Wait waiting={hosted.kind === 'loading'} label={i18n.t('game.loading')} onLook={reveal}>
		{#snippet shape()}
			<GameShape />
		{/snippet}
	</Wait>
	{#if hosted.kind === 'failed'}
		<div class="note failed" role="alert">
			<p>{i18n.t('game.loadFailed')}</p>
			<Button variant="secondary" onclick={host.retry}>{i18n.t('failure.retry')}</Button>
		</div>
	{:else if hosted.kind === 'outdated'}
		<div class="note failed" role="alert">
			<p>{i18n.t('newVersion.title')}</p>
			{#if relaunch.available}
				<Button variant="secondary" onclick={leave}>{i18n.t(relaunch.label)}</Button>
			{/if}
		</div>
	{/if}
	<!-- The host mounts the game in it only where it shows, its shape gone: a field the game focuses
	     as it mounts, as on a computer, takes the focus only there. -->
	<div
		class="stage"
		hidden={held}
		{@attach keep}
		{@attach watch}
		{@attach held ? undefined : host.attach}
	></div>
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

	/* With no plaza to show, a row over the game: the way back at its start, the sound and the eye at
	   its end, and the room's mark and the audience's counter between, the mark after the way back and
	   the counter before the sound; on a computer, as they are over the column (below). */
	.actions {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		width: 100%;
		padding: var(--ui-space-2) var(--ui-space-3);
	}

	/* They wrap, a mark under another, rather than run under the buttons beside them. */
	.chips {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.crowd {
		margin-inline-start: auto;
	}

	.mark,
	.final,
	.crowd {
		display: flex;
	}

	.tools {
		display: flex;
		gap: var(--ui-space-2);
		margin-inline-start: auto;
	}

	/* The way back: round, as the sound and the eye are, its words for screen readers alone; and on a
	   computer, its icon and its words, as tall, close to its edges, so that its words fit beside the
	   sound and the eye in the column's width (below). */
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
		grid-area: back;
		width: auto;
		min-width: 0;
		padding: 0 var(--ui-space-3) 0 var(--ui-space-2);
		border-radius: var(--ui-radius-float);
		color: var(--ui-text);
	}

	:global(html[data-layout='computer']) .words {
		position: static;
		width: auto;
		min-width: 0;
		height: auto;
		clip: auto;
		text-overflow: ellipsis;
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

	/* On a computer, as wide as the plaza's column within a closer inset, which leaves the narrowest
	   column room for them all: the way back in its words, and the sound and the eye at the other end,
	   with the room's mark and the audience's counter under them. Over the column, and with no plaza
	   beside the game, in a row over it where they'd be over the column, from the screen's left, so
	   that the eye stays under the pointer that hides or shows the plaza, and the rest where they
	   were. Where the words are longer than that, as on a page zoomed in, they're cut short rather
	   than leave the column. The sound's and the eye's track is `auto`, never `max-content`, at
	   which the mark and the counter under both tracks would widen it past them, cutting the way
	   back's words short in the narrowest column. Not while the screen is cramped, where they step
	   aside (below). */
	:global(html[data-layout='computer']) .screen:not(.typing) .actions {
		display: grid;
		grid-template-areas:
			'back tools'
			'chips chips';
		grid-template-columns: minmax(0, max-content) auto;
		justify-content: space-between;
		row-gap: 0;
		width: calc(var(--ui-size-plaza-column) - 2 * var(--ui-space-3));
		padding: 0;
	}

	.column .actions {
		top: calc(var(--ui-space-3) + env(safe-area-inset-top));
		left: calc(var(--ui-space-3) + env(safe-area-inset-left));
	}

	:global(html[data-layout='computer']) .full .actions {
		margin: var(--ui-space-3) 0 0 var(--ui-space-3);
	}

	/* The mark and the counter keep a gap of their own over them rather than the grid's, which an
	   empty row keeps: with neither showing, it would push the game down under the row over it. */
	:global(html[data-layout='computer']) .chips {
		grid-area: chips;
		margin-top: var(--ui-space-3);
	}

	:global(html[data-layout='computer']) .crowd {
		margin-inline-start: 0;
	}

	:global(html[data-layout='computer']) .tools {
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

	/* At the game's sides, on a phone turned sideways, over the game's sky, from its top: the way back
	   on one side, and the gestures' and the sound's buttons stacked on the other. A press between
	   them is the game's, whose column keeps to the room they leave. */
	.alone {
		position: relative;
	}

	.alone .actions {
		position: absolute;
		z-index: 1;
		inset: 0 0 auto;
		justify-content: space-between;
		align-items: flex-start;
		padding: var(--ui-space-2);
		pointer-events: none;
	}

	.alone .actions :global(:is(button, .chip)) {
		pointer-events: auto;
	}

	.alone .stage {
		--kit-room: calc(100% - 2 * var(--band-side));
		--kit-column: min(var(--kit-room), var(--wide-column));
	}

	.slim .chips {
		display: contents;
	}

	.slim .tools {
		flex-direction: column;
		gap: var(--ui-space-1);
	}

	.alone .mark {
		position: absolute;
		top: calc(var(--ui-space-2) + var(--ui-size-round) + var(--ui-space-1));
		left: var(--ui-space-1);
	}

	.alone .crowd {
		position: absolute;
		top: calc(var(--ui-space-2) + var(--ui-size-round) + var(--ui-size-chip) + var(--ui-space-2));
		left: var(--ui-space-2);
		max-width: calc(var(--band-side) - var(--ui-space-3));
	}

	.band .mark {
		position: absolute;
		top: calc(50% + var(--ui-size-round) / 2 + var(--ui-space-1));
		left: var(--ui-space-1);
	}

	/* The final's mark, beside the band, for screen readers alone: the band's sides are narrower than
	   its words, so wherever it went it would cover the plaza's players, and the night's card already
	   said the final was next. */
	.final.unseen {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	.band .crowd {
		position: absolute;
		top: var(--ui-space-1);
		left: var(--ui-space-2);
		max-width: calc(var(--band-side) - var(--ui-space-3));
	}

	/* Cramped while the player types, out of the game's way. */
	.typing .actions,
	.typing .watching {
		display: none;
	}

	/* While the player watches, the chip that says so, at the top of the game's place: under the
	   buttons' row, or beside the band, under the band, and over a phone's strip or a computer's
	   column, the first thing under it. A chip, as the room's others, on the raised tone, but its words
	   wrap where they're wider than the screen, as on the founder's phone in Spanish: between its two
	   parts first, the dot ending the first line. */
	.watching {
		display: flex;
		flex: none;
		justify-content: center;
	}

	.watch {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		max-width: calc(100% - 2 * var(--ui-space-3));
		min-height: var(--ui-size-chip);
		margin: var(--ui-space-2) 0;
		padding: var(--ui-space-1) var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-chip);
		text-align: center;
	}

	.watch :global(svg) {
		flex: none;
	}

	.part {
		display: inline-block;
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

	/* Alone on the screen, a game fills its place, which never scrolls: marked as one that does, the
	   d-pad would go through the whole game, to its secret card at the foot, before the buttons right
	   beside it. What the game lays over itself, as a sheet's veil, stays under those buttons, in use
	   while it shows, as they are over the game on a phone held upright. */
	.alone .stage {
		overflow: hidden;
		isolation: isolate;
	}

	.stage[hidden] {
		display: none;
	}

	.stage > :global(.game) {
		flex: 1;
		min-height: 0;
	}
</style>
