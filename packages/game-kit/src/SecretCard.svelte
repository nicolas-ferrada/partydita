<script lang="ts">
	// The secret card, which a game draws in streamer mode, in its frame's `secret`: what would break
	// the game if a viewer saw it, as the player's word, in one small card in a corner of their own
	// screen, where a streamer's webcam covers it. Face down, it shows only "Secret" and how to turn
	// it, and its content isn't on the page at all, for screen readers either; a press turns it up,
	// and another down, and it turns down by itself as the game says. It sits over the margin beside
	// the game's place where that has room for it, as on a computer, so that it's the window's corner
	// the webcam covers, or else in the place's own corner, which the frame makes room for. Dragged,
	// it snaps to the nearest corner, and "Move" steps it to the next, for the keyboard and a gamepad;
	// the device keeps the corner, the same for every game.
	import { tick, untrack, type Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import { FORGETFUL, type GameMemory } from './memory';
	import { EASE, lessMotion } from './motion';
	import {
		CARD_GAP,
		cardRoom,
		cardSize,
		cornerBoxes,
		cornerIn,
		keepCorner,
		nearestCorner,
		nextCorner,
		type CardBox,
		type CardSize,
		type SecretCorner,
	} from './secretCorners';
	import { secretPlaceOf } from './secretPlace';
	import type { KitTranslate } from './texts';

	let {
		kit,
		memory = FORGETFUL,
		turnDownOn,
		children,
	}: {
		kit: KitTranslate;
		/**
		 * Where the device keeps the card's corner: game-kit's memory (`GameContext.kitMemory`), the
		 * same for every game. Nothing is kept when left out.
		 */
		memory?: GameMemory | undefined;
		/** The card turns face down as this changes, as a new round, or the hands turning. */
		turnDownOn: string | number;
		/** The secret, drawn only while the card is face up. */
		children: Snippet;
	} = $props();

	/** How far a press moves before it's a drag rather than a press, in CSS pixels. */
	const DRAG_PX = 6;
	/** How long the card takes to settle into its corner, in milliseconds. */
	const SNAP_MS = 220;

	const where = secretPlaceOf();
	let corner = $state<SecretCorner>(cornerIn(untrack(() => memory) ?? FORGETFUL));
	let up = $state(false);

	// Down again each time the game says so, and as it starts: never up again by itself, even where
	// what it says comes back to what it was, as a phase's name in the next round. What it says is
	// compared, not merely read: a game reads it off each snapshot, which a fresh one replaces with
	// the same value, as a clue coming in, and that leaves the card as it is.
	let said = untrack(() => turnDownOn);
	$effect.pre(() => {
		const now = turnDownOn;
		if (now === said) return;
		said = now;
		untrack(() => {
			up = false;
		});
	});

	// The screen and the game's place, as they are now: the margin beside the place, and the card's
	// size, follow them. Drawn to HTML, there's no screen, and the card takes its smallest size.
	const screenNow = (): CardSize =>
		typeof document === 'undefined'
			? { width: 0, height: 0 }
			: {
					width: document.documentElement.clientWidth,
					height: document.documentElement.clientHeight,
				};
	let screen = $state.raw<CardSize>(screenNow());
	let placed = $state.raw<CardBox | null>(null);
	const measure = (): void => {
		screen = screenNow();
		const box = where.place()?.getBoundingClientRect();
		placed = box ? { left: box.left, top: box.top, width: box.width, height: box.height } : null;
	};
	$effect(() => {
		const place = where.place();
		measure();
		window.addEventListener('resize', measure);
		const sizes =
			place && typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
		if (place) sizes?.observe(place);
		return () => {
			window.removeEventListener('resize', measure);
			sizes?.disconnect();
		};
	});

	const size = $derived(cardSize(screen));
	const spots = $derived(cornerBoxes(screen, placed ?? { left: 0, top: 0, ...screen }, size));
	const overMargin = $derived(spots[corner].overMargin);

	// In the place, the card takes its room along one of its edges.
	$effect(() => {
		where.take(overMargin ? null : cardRoom(placed ?? screen, size, corner));
		return () => where.take(null);
	});

	let card = $state<HTMLElement>();
	/** The press going on, from where it went down, and whether it drags. */
	let press: { id: number; x: number; y: number; dragging: boolean } | null = null;
	/** How far the card is dragged from its corner, while it is. */
	let offset = $state.raw<{ x: number; y: number } | null>(null);
	/** A drag just ended, and the click it may end with is no press. */
	let swallowNext = false;

	/** Puts the card in `next`, keeps it there, and moves it in from `from`, where it showed. */
	const settle = async (next: SecretCorner, from: DOMRect | undefined): Promise<void> => {
		offset = null;
		corner = next;
		keepCorner(memory ?? FORGETFUL, next);
		await tick();
		if (card === undefined || from === undefined || lessMotion()) return;
		const to = card.getBoundingClientRect();
		card.animate(
			[
				{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` },
				{ transform: 'none' },
			],
			{ duration: SNAP_MS, easing: EASE.outCubic },
		);
	};

	const turn = (): void => {
		up = !up;
	};

	const step = (): void => {
		void settle(nextCorner(corner), card?.getBoundingClientRect());
	};

	// A press is followed off the card too, where a quick drag goes before the card follows it.
	const follow = (on: boolean): void => {
		for (const [type, run] of [
			['pointermove', move],
			['pointerup', lift],
			['pointercancel', cancel],
		] as const) {
			if (on) window.addEventListener(type, run);
			else window.removeEventListener(type, run);
		}
	};

	const down = (event: PointerEvent): void => {
		if (!event.isPrimary || event.button !== 0) return;
		swallowNext = false;
		press = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
		follow(true);
	};

	const move = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		const x = event.clientX - press.x;
		const y = event.clientY - press.y;
		if (!press.dragging) {
			if (Math.hypot(x, y) < DRAG_PX) return;
			press.dragging = true;
			// From here on, the press's events go to the card, so that the click it ends with does too.
			card?.setPointerCapture(event.pointerId);
		}
		offset = { x, y };
	};

	const lift = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		const { dragging } = press;
		press = null;
		follow(false);
		if (!dragging || card === undefined) return;
		swallowNext = true;
		const from = card.getBoundingClientRect();
		measure();
		void settle(nearestCorner(from, spots), from);
	};

	const cancel = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		press = null;
		follow(false);
		offset = null;
	};

	$effect(() => () => follow(false));

	// The click a drag ends with is no press: neither turns the card nor moves it. The next press
	// starts with its own pointer going down, and a click from the keyboard or a gamepad (no
	// pointer's, `detail` 0) always is one.
	const swallow = (event: MouseEvent): void => {
		if (!swallowNext || event.detail === 0) return;
		swallowNext = false;
		event.stopPropagation();
		event.preventDefault();
	};
</script>

<div
	class={['secret', corner, overMargin ? 'margin' : 'inside', up && 'up', offset && 'dragging']}
	style:width="{size.width}px"
	style:height="{size.height}px"
	style:--gap="{CARD_GAP}px"
	style:--card="{size.width}px"
	style:transform={offset ? `translate(${offset.x}px, ${offset.y}px)` : undefined}
	role="group"
	bind:this={card}
	onpointerdown={down}
	onclickcapture={swallow}
>
	<button type="button" class="face" aria-pressed={up} onclick={turn}>
		<span class="said">{kit(up ? 'kit.secretUp' : 'kit.secretDown')}</span>
		<span class="hint">
			<Icon icon={up ? ICONS.visibilityOff : ICONS.visibility} size={14} />
			<span class="words">{kit(up ? 'kit.secretHide' : 'kit.secretSee')}</span>
		</span>
		<span class="body">
			{#if up}
				{@render children()}
			{:else}
				<span class="back" aria-hidden="true">{kit('kit.secret')}</span>
			{/if}
		</span>
	</button>
	<button type="button" class="move" aria-label={kit('kit.secretMove')} onclick={step}>
		<Icon icon={ICONS.openWith} size={18} />
	</button>
</div>

<style>
	/* Over everything in the game's place but its own layers, as a question, which cover it. In the
	   place, it's in the place's corner, in the room the frame makes; over a margin, in the screen's
	   corner. A finger that drags it never scrolls the page. Its back in the game's pink and lilac, as
	   a card's back, with dark words; its face dark, with the secret in white. */
	.secret {
		position: absolute;
		z-index: 20;
		box-sizing: border-box;
		display: flex;
		border: 2px solid rgb(255 255 255 / 55%);
		border-radius: 14px;
		background: linear-gradient(135deg, var(--kit-pink), var(--kit-lilac));
		box-shadow: 0 4px 16px rgb(0 0 0 / 40%);
		color: var(--kit-ink);
		touch-action: none;
		-webkit-touch-callout: none;
		user-select: none;
		-webkit-user-select: none;
	}

	.secret.up {
		border-color: rgb(255 255 255 / 30%);
		background: var(--kit-top);
		color: #fff;
	}

	.secret.margin {
		position: fixed;
	}

	.top-left {
		top: var(--gap);
		left: var(--gap);
	}

	.top-right {
		top: var(--gap);
		right: var(--gap);
	}

	.bottom-right {
		right: var(--gap);
		bottom: var(--gap);
	}

	.bottom-left {
		bottom: var(--gap);
		left: var(--gap);
	}

	.dragging {
		box-shadow: 0 8px 28px rgb(0 0 0 / 55%);
		cursor: grabbing;
	}

	/* Its two presses side by side, so that a d-pad goes from one to the other: the card, which turns
	   it, and "Move" along its side. */
	.face,
	.move {
		box-sizing: border-box;
		margin: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		touch-action: none;
		-webkit-tap-highlight-color: transparent;
	}

	.face {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		padding: 0 4px 6px 8px;
		border-radius: 12px 0 0 12px;
		text-align: center;
		cursor: pointer;
	}

	/* Its state, for screen readers alone: the back's words and the hint show it. */
	.said {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* How to turn it, along its top. */
	.hint {
		display: flex;
		flex: none;
		align-items: center;
		gap: 4px;
		height: 28px;
		font-size: max(11px, calc(var(--card) * 0.06));
		font-weight: 700;
		opacity: 0.85;
	}

	.hint .words {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* What's under it: "Secret" on its back, or the secret, centered in what the hint leaves. */
	.body {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 0;
		overflow: hidden;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.back {
		font-size: calc(var(--card) * 0.12);
		font-weight: 900;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}

	/* Its icon at the top, in line with the hint. */
	.move {
		display: flex;
		flex: none;
		justify-content: center;
		width: 30px;
		padding: 5px 0 0;
		border-radius: 0 12px 12px 0;
		opacity: 0.85;
		cursor: grab;
	}

	/* The ring inside each press, so that it says which of the two has the focus. */
	.face:focus,
	.move:focus {
		outline: 3px solid #0b62d6;
		outline-offset: -3px;
	}

	:global(html:not([data-gamepad])) .face:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .move:focus:not(:focus-visible) {
		outline: none;
	}
</style>
