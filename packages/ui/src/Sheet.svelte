<script lang="ts">
	// A sheet: what opens over the screen to hold one of its screens, as "Your profile" or the room's
	// QR code. On a phone, it comes up from the screen's foot with its handle, never taller than the
	// screen leaves under the row of the chip and the gear, and stands on a phone's keyboard while one
	// covers the page; on a computer, it's a panel at the right, under the row of the gear and over the
	// row of Play, as tall as what it holds. Its title heads it, after an icon where it has one, with
	// what its holder puts at its end, as a small switch, and a round "Close", under what its holder
	// puts over it, as a logo; where its head shows more than words, as the room's code under its
	// label, what its holder draws there instead, the title still naming it for screen readers. All
	// of it scrolls where what it holds doesn't fit; as a computer's panel, its head stays put while
	// what it holds scrolls under it, with a thin scroll bar and a fade at its foot while there's more
	// below. A veil covers the rest of the screen, and a tap on it closes the sheet, unless its holder
	// says a stray tap would cost the player something. It
	// takes the focus as it opens, on itself unless what it holds took it first, and gives it back to
	// what had it as it closes. Escape and a controller's B close it too, from whoever drives the keys, which calls
	// `onClose` as the veil does; and on a phone, a finger's swipe down from its handle or its head, or
	// from anywhere in it while what it holds shows its top (`swipeDown`), which it follows, springing
	// back short of closing. While a question over it asks the player something, it's out of
	// reach. It tells its holder how tall it is, as that changes. Where it shows a step within itself,
	// as one setting's choices within the settings, a round Back heads it in Close's place, which its
	// holder wires as it wires Escape. Where what it holds fills it, as the Shop, which pins its parts
	// and scrolls within itself, it stands as tall as it may, whatever it holds.
	//
	// In the room the screen gives it (sheetRoom.svelte.ts), it tells the screen how tall it stands,
	// and whether a keyboard covers part of the page; while the screen's box shows over it, as the
	// plaza's on a phone held upright, its veil lets the box show, and it keeps the box's least height
	// clear under the screen's top, besides what its holder says covers it. Opened over another sheet
	// there, as the account screen over "Your profile", its veil shades that sheet, and the box too,
	// so that the one under it, taller, never shows unshaded around it. While the screen says it
	// shows through, as the plaza in close on the player beside a computer's panel, its veil, over
	// another or not, shades nothing, and still takes a tap outside.
	//
	// One with nothing that closes it, as the entry, stays until what it holds is done: no "Close"
	// and no veil, so that what's around it, as the screen's bar, stays within reach, and it takes the
	// focus in the frame it first shows in, so that a first screen measures nothing as it mounts.
	//
	// A title screen's card, as the entry, is the same sheet on a phone; on a computer, it's a card
	// at the screen's left, in the middle of its height, over a shade from that side that leaves the
	// plaza bright at its right, and it fades in where a panel slides.
	import type { Snippet } from 'svelte';
	import { borderHeight } from './borderHeight';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import type { IconName } from './icons';
	import { inertWhile } from './inert';
	import { focusedNow, holdFocus } from './layer';
	import { sheetRoomHere } from './sheetRoom.svelte';
	import { swipeDown } from './swipeDown';
	import { visiblePart, type VisiblePart } from './visiblePart';
	import { zoomOf } from './zoom';

	let {
		title,
		icon,
		head,
		close,
		back,
		onBack,
		busy = false,
		fills = false,
		outsideCloses = true,
		covered = false,
		top,
		titleCard = false,
		onClose,
		onHeight,
		lead,
		end,
		children,
	}: (
		| {
				/** "Close", in the language on screen: its round button's name, and the veil's. */
				close: string;
				/** Closes it: its round button, a tap outside where it may, and Back from its holder. */
				onClose: () => void;
		  }
		| { close?: undefined; onClose?: undefined }
	) & {
		/** Its title, which names it for screen readers too. */
		title: string;
		/** A chrome icon before its title, in a disc, as the terms' sheet's. */
		icon?: IconName | undefined;
		/**
		 * What shows in its title's place, where that's more than words, as the room's code under its
		 * label or a member's face beside their name: it holds its own heading, and the title still
		 * names the sheet for screen readers.
		 */
		head?: Snippet | undefined;
		/**
		 * Back, in the language on screen, where it shows a step within itself: its round button's
		 * name, at its head's start, in Close's place. With `onBack`.
		 */
		back?: string | undefined;
		/** Goes back a step within it: its round Back. */
		onBack?: (() => void) | undefined;
		/** Whether what it holds is still on its way. */
		busy?: boolean;
		/**
		 * Whether what it holds fills it: it stands as tall as it may, and what it holds is as tall as
		 * what's left of it, at least, to lay out and scroll within itself.
		 */
		fills?: boolean;
		/** Whether a tap outside closes it: not where a stray tap would cost the player something. */
		outsideCloses?: boolean;
		/** Whether a question over it asks the player something, which keeps it out of reach. */
		covered?: boolean;
		/**
		 * How much of the screen's top, in CSS pixels, covers what's under it, as the screen's bar and
		 * its notices over the entry: it stays under that too.
		 */
		top?: number | undefined;
		/** Whether it's a title screen's card, as the entry: at the screen's left on a computer. */
		titleCard?: boolean;
		/** Its height in CSS pixels, as it first lays out and on every change. */
		onHeight?: ((height: number) => void) | undefined;
		/**
		 * What goes over its head, as the brand's logo over the entry, which lays itself out there: it
		 * stands as the sheet's own piece, so that one that shows nothing, as where only a computer
		 * shows it, takes no room.
		 */
		lead?: Snippet | undefined;
		/** What goes at its head's end, as the entry's language switch. */
		end?: Snippet | undefined;
		children: Snippet;
	} = $props();

	const id = $props.id();
	// Whether it stays until what it holds is done, with nothing that closes it.
	const stays = $derived(onClose === undefined);
	// The room the screen gives it, if any, and what shows over it there.
	const room = sheetRoomHere();
	const opened = room?.open();
	const box = $derived(room?.box ?? 'none');
	// Whether the screen shows through its veil now.
	const clear = $derived(room?.clear ?? false);
	// Whether it opened over another sheet, whose veil it shades, over the screen's box too.
	const over = opened?.over ?? false;
	// Its height, as it lays out and on every change, for the room.
	let height = $state<number>();
	// What had the focus as it opened, read before anything it holds can take it.
	const before = focusedNow();
	const open = (sheet: HTMLElement) => {
		if (!stays) {
			const giveBack = holdFocus(sheet, before);
			// Taking the focus lays the page out already: measured now, the screen's box takes its
			// size over it in the frame it first shows in, rather than in the next. In its own pixels,
			// as the resize observer measures it from then on.
			if (opened) height = sheet.getBoundingClientRect().height / zoomOf(sheet);
			return giveBack;
		}
		let giveBack: (() => void) | undefined;
		const frame = requestAnimationFrame(() => {
			giveBack = holdFocus(sheet, before);
		});
		return () => {
			cancelAnimationFrame(frame);
			giveBack?.();
		};
	};

	// What shows of the page where a phone's keyboard covers part of it: measured first in the frame
	// it first shows in, which lays the page out anyway, and again as the visible part or the page's
	// own viewport changes. In the sheet's own pixels, where the viewports are the screen's, which the
	// page's zoom on a big screen makes more, as a big tablet's.
	let visible = $state.raw<VisiblePart>();
	const followVisible = (sheet: HTMLElement) => {
		const viewport = window.visualViewport;
		if (!viewport) return;
		const fit = () => {
			const part = visiblePart(viewport, document.documentElement.clientHeight);
			const zoom = zoomOf(sheet);
			visible = part && { foot: part.foot / zoom, height: part.height / zoom };
		};
		const first = requestAnimationFrame(fit);
		viewport.addEventListener('resize', fit);
		viewport.addEventListener('scroll', fit);
		window.addEventListener('resize', fit);
		return () => {
			cancelAnimationFrame(first);
			viewport.removeEventListener('resize', fit);
			viewport.removeEventListener('scroll', fit);
			window.removeEventListener('resize', fit);
		};
	};

	// Its head, which a swipe down that starts on it, or on the handle over it, moves however what it
	// holds is scrolled.
	let grip = $state<HTMLElement>();
	// Its head's height, which a computer's panel keeps clear at its top as the focus brings what it
	// holds into view, since the head stays over it there.
	let headHeight = $state<number>();

	const measured = (next: number): void => {
		height = next;
		onHeight?.(next);
	};
	// The room hears how it stands as that changes, and that it closed as it goes.
	$effect(() => {
		if (height !== undefined) opened?.stand(height, visible !== undefined);
	});
	$effect(() => () => opened?.close());
</script>

<!-- Outside the sheet, a tap closes it, where it may. The keyboard and a gamepad close it with Escape
     and B, so this takes no focus. -->
{#if onClose && outsideCloses}
	<button
		type="button"
		class={{ veil: true, boxed: box !== 'none' && !over, over, clear }}
		tabindex="-1"
		aria-label={close}
		onclick={onClose}
	></button>
{:else if onClose}
	<div class={{ veil: true, boxed: box !== 'none' && !over, over, clear }}></div>
{/if}

<!-- Behind a title card on a computer, the shade from the screen's left. -->
{#if titleCard}
	<div class="shade"></div>
{/if}

<div
	class={{ sheet: true, stays, boxed: box === 'shown', card: titleCard, fills }}
	role={stays ? 'region' : 'dialog'}
	aria-modal={stays ? undefined : 'true'}
	aria-labelledby={head ? undefined : `${id}-title`}
	aria-label={head ? title : undefined}
	aria-busy={busy}
	tabindex="-1"
	style:--sheet-top={top === undefined ? undefined : `${top}px`}
	style:--sheet-foot={visible ? `${visible.foot}px` : undefined}
	style:--sheet-height={visible ? `${visible.height}px` : undefined}
	style:--sheet-head={headHeight === undefined ? undefined : `${headHeight}px`}
	{@attach inertWhile(covered)}
	{@attach open}
	{@attach followVisible}
	{@attach (opened || onHeight) && borderHeight(measured)}
	{@attach onClose && swipeDown({ close: onClose, grip: () => grip })}
>
	{#if lead}
		<div class="lead">{@render lead()}</div>
	{/if}
	<div class="head" bind:this={grip} {@attach borderHeight((height) => (headHeight = height))}>
		{#if back !== undefined && onBack}
			<IconButton icon="back" label={back} onclick={onBack} />
		{/if}
		{#if icon}
			<span class="mark"><Icon name={icon} /></span>
		{/if}
		{#if head}
			<div class="title">{@render head()}</div>
		{:else}
			<h2 id="{id}-title">{title}</h2>
		{/if}
		{#if end}
			<div class="end">{@render end()}</div>
		{/if}
		{#if onClose && close !== undefined && (back === undefined || !onBack)}
			<IconButton icon="close" label={close} onclick={onClose} />
		{/if}
	</div>
	<div class="body">
		{@render children()}
	</div>
	<!-- A computer's panel's fade at its foot, over what it holds while there's more below. -->
	<div class="more"></div>
</div>

<style>
	/* Over the plaza, the screen's bar and its notices, and under a dialog over it and the maintenance
	   screen. */
	.veil {
		position: fixed;
		z-index: 5;
		inset: 0;
		padding: 0;
		border: 0;
		background: var(--ui-veil);
		cursor: default;
		-webkit-tap-highlight-color: transparent;
		animation: fade 0.2s ease-out;
		transition: background-color 0.25s ease-out;
	}

	/* Under the screen's box, which shows over the sheet rather than under a shade: still a tap
	   outside the sheet closes it. */
	.veil.boxed {
		background: transparent;
	}

	/* Over another sheet, its veil goes over that one too, as the sheets come in the page in the
	   order they open, so that the one under it never shows unshaded around it. */
	.veil.over {
		z-index: 6;
	}

	/* While the screen shows through, as the plaza in close on the player: its shade fades away, and
	   back as it ends. */
	.veil.clear {
		background: transparent;
	}

	/* A phone's: along the foot of what shows of the screen, on a phone's keyboard while one covers
	   it, within the safe area's sides, its top corners rounded, and no taller than what shows under
	   the row of the chip and the gear, or on a screen as short as a phone turned sideways or zoomed
	   in, a tenth of it, so that what it holds has room; nor than what shows under what its holder
	   says covers the screen's top. Where the screen is wider than a phone's, as a tablet's or a
	   phone's turned sideways, as wide as a computer's panel, in the middle. All of it scrolls, its
	   head too, where what it holds doesn't fit, with room on every side for a control's focus ring,
	   and over a phone's home indicator. */
	.sheet {
		--side: var(--ui-space-4);
		--sheet-clear: max(
			env(safe-area-inset-top) + min(2 * var(--ui-size-inset) + var(--ui-size-float), 10%),
			var(--sheet-top, 0px)
		);
		position: fixed;
		z-index: 6;
		right: env(safe-area-inset-right);
		bottom: calc(100% - var(--sheet-foot, 100%));
		left: env(safe-area-inset-left);
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		max-width: var(--ui-size-sheet-width);
		max-height: calc(var(--sheet-height, 100%) - var(--sheet-clear));
		margin: 0 auto;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: var(--ui-space-2) var(--side) calc(var(--ui-space-6) + env(safe-area-inset-bottom));
		border-radius: var(--ui-radius-sheet) var(--ui-radius-sheet) 0 0;
		background: var(--ui-sheet);
		color: var(--ui-text);
		box-shadow: var(--ui-lift-sheet);
		--sheet-enter: translateY(100%);
		--sheet-enter-opacity: 1;
		animation: enter 0.25s ease-out;
		/* Back where it stands, as a swipe down that doesn't close it lets go. */
		transition: transform 0.25s ease-out;
	}

	/* Under the screen's box: no taller than leaves the box its least height under the row of the
	   chip and the gear over its top, with the screen's inset over it and under it, within the safe
	   area, nor than what shows under what its holder says covers the screen's top. */
	.sheet.boxed {
		--sheet-clear: max(
			env(safe-area-inset-top) + 2 * var(--ui-size-inset) + var(--ui-size-float) +
				var(--ui-size-box),
			var(--sheet-top, 0px)
		);
	}

	/* One that its holder fills: as tall as it may stand, whatever it holds, and what it holds as tall
	   as what's left of it, at least. Where that's more, all of it scrolls, as any sheet's. On a phone,
	   less room at its foot, under what stays there rather than scrolls past it. */
	.sheet.fills {
		height: 100%;
		padding-bottom: calc(var(--ui-space-3) + env(safe-area-inset-bottom));
	}

	.sheet.fills .body {
		flex: 1 1 auto;
	}

	/* Its handle, which says it's a sheet: nothing to press, since a tap outside or "Close" close it,
	   and a swipe down from it too. */
	.sheet::before {
		content: '';
		flex: none;
		align-self: center;
		width: var(--ui-size-handle-width);
		height: var(--ui-size-handle-height);
		border-radius: calc(var(--ui-size-handle-height) / 2);
		background: var(--ui-raised);
	}

	/* A computer's: a panel at the right, under the row of the gear, and what its holder says covers
	   the screen's top, and over the row of Play, never over either, as tall as what it holds, and
	   scrolling past that. */
	:global([data-layout='computer']) .sheet {
		--side: var(--ui-space-6);
		--sheet-from: calc(
			max(
					env(safe-area-inset-top) + var(--ui-size-inset-top) + var(--ui-size-float),
					var(--sheet-top, 0px)
				) +
				var(--ui-space-4)
		);
		top: var(--sheet-from);
		right: calc(env(safe-area-inset-right) + var(--ui-size-inset));
		bottom: auto;
		left: auto;
		width: var(--ui-size-sheet-width);
		max-height: calc(
			100% - var(--sheet-from) - env(safe-area-inset-bottom) - var(--ui-size-inset) -
				var(--ui-size-play) - var(--ui-space-4)
		);
		padding: var(--ui-space-5) var(--side) var(--ui-space-6);
		border-radius: var(--ui-radius-sheet);
		box-shadow: var(--ui-lift-3);
		--sheet-enter: translateX(var(--ui-space-4));
		--sheet-enter-opacity: 0;
	}

	:global([data-layout='computer']) .sheet::before {
		display: none;
	}

	/* A computer's panel, not a title card: what it holds scrolls under its head, which stays put at
	   its top, the head's spacing its own, and over its fade, which stands as its foot's spacing. The
	   focus brings what it reaches into view clear of both. Its scroll bar shows thin, in the theme's
	   outline over nothing, where the system shows one. */
	:global([data-layout='computer']) .sheet:not(.card) {
		row-gap: 0;
		padding-top: 0;
		padding-bottom: 0;
		scroll-padding-top: var(--sheet-head, 0px);
		scroll-padding-bottom: var(--ui-space-7);
		scrollbar-color: var(--ui-border) transparent;
		scrollbar-width: thin;
	}

	/* Its head, across the panel's whole width, in the panel's tone, over what scrolls under it. */
	:global([data-layout='computer']) .sheet:not(.card) .head {
		position: sticky;
		z-index: 1;
		top: 0;
		margin: 0 calc(-1 * var(--side));
		padding: var(--ui-space-5) var(--side) var(--ui-space-3);
		background: var(--ui-sheet);
	}

	/* One that stays: under any veil, as the settings' opened over the entry, and over the screen's
	   bar and its notices, which it stays under. */
	.sheet.stays {
		z-index: 4;
	}

	/* A title card's on a computer: at the screen's left, as wide as a title card, a gap from the
	   screen's top, and from what its holder says covers it, and from its foot, and in the middle of
	   the height between them, as tall as what it holds and scrolling past that. Where the browser
	   can't size it to what it holds, it's as tall as that height. It fades in, rather than slide:
	   nothing moves it, so that what its holder pins to the screen within it stays there. */
	:global([data-layout='computer']) .sheet.card {
		--side: var(--ui-space-7);
		--sheet-from: max(
			env(safe-area-inset-top) + var(--ui-size-inset),
			var(--sheet-top, 0px) + var(--ui-space-4)
		);
		--sheet-to: calc(env(safe-area-inset-bottom) + var(--ui-size-inset));
		top: var(--sheet-from);
		right: auto;
		bottom: var(--sheet-to);
		left: calc(env(safe-area-inset-left) + var(--ui-size-title-card-side));
		width: var(--ui-size-title-card);
		height: max-content;
		max-height: calc(100% - var(--sheet-from) - var(--sheet-to));
		margin: auto 0;
		padding: var(--side);
		animation-name: fade;
	}

	/* Behind a title card, on a computer alone: over the plaza, 3D or 2D, which shows through it and
	   takes the presses there, and under the row of the gear and its notices, in the theme's shade
	   from the screen's left, which leaves the plaza bright at the right. */
	.shade {
		display: none;
	}

	:global([data-layout='computer']) .shade {
		position: fixed;
		z-index: 1;
		inset: 0;
		display: block;
		background: var(--ui-title-shade);
		pointer-events: none;
		animation: fade 0.25s ease-out;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}

	/* As it opens: up from the foot on a phone, in from the right on a computer. One animation for
	   both, from what each layout says, so that a page turning from one to the other, as zoomed in,
	   never plays it again over what the player is reading. */
	@keyframes enter {
		from {
			opacity: var(--sheet-enter-opacity);
			transform: var(--sheet-enter);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.veil,
		.sheet,
		:global([data-layout='computer']) .shade {
			animation: none;
		}

		.veil,
		.sheet {
			transition: none;
		}
	}

	/* It takes the focus only so that Tab starts from it and a screen reader reads it: no ring. */
	.sheet:focus {
		outline: none;
	}

	/* What its holder puts over its head, which lays itself out as one of the sheet's pieces. */
	.lead {
		display: contents;
	}

	/* Its title, with Close at its end, or Back at its start. */
	.head {
		display: flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-3);
	}

	/* Its icon in a disc of the raised tone, as a notice's. */
	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	h2 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	/* A title card's title, on a computer, in the title's type. */
	:global([data-layout='computer']) .card h2 {
		font: var(--ui-text-title);
	}

	.title {
		flex: 1;
		min-width: 0;
	}

	.end {
		flex: none;
	}

	/* What it holds, one piece under the other. */
	.body {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: var(--ui-space-5);
	}

	/* A computer's panel's fade: at its foot, as wide as it, from nothing to the panel's tone, which
	   stays at the panel's foot over what it holds while there's more below, and comes to rest after
	   what it holds, over nothing, once all of it shows, so that it shows only while there's more. */
	.more {
		display: none;
	}

	:global([data-layout='computer']) .sheet:not(.card) .more {
		position: sticky;
		bottom: 0;
		display: block;
		flex: none;
		height: var(--ui-space-7);
		margin: 0 calc(-1 * var(--side));
		background: linear-gradient(rgb(var(--ui-sheet-rgb) / 0%), var(--ui-sheet));
		pointer-events: none;
	}
</style>
