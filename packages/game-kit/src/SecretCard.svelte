<script lang="ts">
	// The secret card, which a game draws in streamer mode, in its frame's `secret`: what would break
	// the game if a viewer saw it, as the player's word, in one small card on their own screen, where
	// they put it for a streamer's webcam to cover it. Face down, it shows only its back, "Secret" and
	// how to turn it, and its content isn't on the page at all, for screen readers either; a press
	// turns it over as a card turns, and another back, at once with less motion, and nothing else
	// turns it: it shows the side the player left it on, into the next round, hand or game. Face up,
	// the secret takes its middle, and how to turn it back sits small at its foot. It floats over the
	// game, over the margin beside the game's place too where there's one, as on a computer, and goes
	// wherever it's dragged, whole on the screen; "Move", a small round button beside its top, moves
	// it by the arrows or the d-pad, for the keyboard and a gamepad. The device keeps where it is and
	// the side it shows, the same for every game (`secretSpot.ts`, `secretSide.ts`). It tells the
	// frame where it sits over the game's place, which leaves the phase room at its foot to scroll its
	// last controls out from under it (`secretRoom.ts`).
	import { untrack, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { PAD_PRESS, zoomOf, type PadButton } from '@partydita/ui';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import { FORGETFUL, type GameMemory } from './memory';
	import { EASE, lessMotion } from './motion';
	import {
		cardArea,
		cardBox,
		firstSpot,
		keepSpot,
		nudged,
		spotAt,
		spotIn,
		type CardBox,
		type CardSize,
		type CardSpot,
		type Nudge,
	} from './secretSpot';
	import { isUp, keepSide } from './secretSide';
	import { secretPlaceOf } from './secretPlace';
	import type { KitTranslate } from './texts';

	let {
		kit,
		memory = FORGETFUL,
		children,
	}: {
		kit: KitTranslate;
		/**
		 * Where the device keeps the card's spot and side: game-kit's memory
		 * (`GameContext.kitMemory`), the same for every game. Nothing is kept when left out.
		 */
		memory?: GameMemory | undefined;
		/**
		 * The secret, drawn only while the card is face up, in its middle, each size a share of the
		 * card's width (`--card`), which it never spills out of.
		 */
		children: Snippet;
	} = $props();

	/** How far a press moves before it's a drag rather than a press, in CSS pixels. */
	const DRAG_PX = 6;
	/** How long each half of a turn takes, in milliseconds: edge-on, then the other side in. */
	const HALF_TURN_MS = 150;
	/** The room "Move" takes beside the card, its gap included, in CSS pixels. */
	const HANDLE = 30;

	const where = secretPlaceOf();
	/** Where the player put it, or null until they first do: it then sits at its first spot. */
	let moved = $state.raw<CardSpot | null>(spotIn(untrack(() => memory) ?? FORGETFUL));
	let up = $state(isUp(untrack(() => memory) ?? FORGETFUL));

	/** Keeps the side `to` for the next time the card shows. */
	const keepFace = (to: boolean): void => keepSide(memory ?? FORGETFUL, to);

	/** The card's press, which is the card itself, and turns. */
	let face = $state<HTMLElement>();
	/**
	 * The turn under way, null while none is, and the side it lands on until the half, null after,
	 * as the side it landed on turns in.
	 */
	let turning: { motion: Animation; to: boolean | null } | null = null;

	const stopTurning = (): void => {
		turning?.motion.cancel();
		turning = null;
	};

	$effect(() => stopTurning);

	// How many of the screen's pixels each of the card's own takes, as the page grows on a big screen:
	// the screen, the game's place and a drag are read in the screen's, and the card placed in its own.
	const zoomNow = (): number => untrack(() => zoomOf(face ?? document.documentElement));
	// The screen and the game's place, as they are now: where the card can go, and its size, follow
	// them. Drawn to HTML, there's no screen, and the card takes its smallest size.
	const screenNow = (): CardSize => {
		if (typeof document === 'undefined') return { width: 0, height: 0 };
		const zoom = zoomNow();
		return {
			width: document.documentElement.clientWidth / zoom,
			height: document.documentElement.clientHeight / zoom,
		};
	};
	let screen = $state.raw<CardSize>(screenNow());
	let placed = $state.raw<CardBox | null>(null);
	const measure = (): void => {
		screen = screenNow();
		const box = where.place()?.getBoundingClientRect();
		const zoom = zoomNow();
		placed = box
			? {
					left: box.left / zoom,
					top: box.top / zoom,
					width: box.width / zoom,
					height: box.height / zoom,
				}
			: null;
	};
	// The place moves without changing size as the app slides it in, as to a table on a computer: it's
	// read again once whatever holds it ends a move, where its spot is the one it stays at.
	const settled = (event: Event): void => {
		const place = where.place();
		if (place && event.target instanceof Node && event.target.contains(place)) measure();
	};
	$effect(() => {
		const place = where.place();
		measure();
		window.addEventListener('resize', measure);
		window.addEventListener('transitionend', settled, true);
		window.addEventListener('animationend', settled, true);
		const sizes =
			place && typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
		if (place) sizes?.observe(place);
		return () => {
			window.removeEventListener('resize', measure);
			window.removeEventListener('transitionend', settled, true);
			window.removeEventListener('animationend', settled, true);
			sizes?.disconnect();
		};
	});

	const area = $derived(cardArea(screen, placed));
	const spot = $derived(moved ?? firstSpot(area));
	const box = $derived(cardBox(spot, area));

	// Where it sits over the game's place, from the place's top left, for the frame to leave room
	// under it: placed on the screen, it's that far from the place's corner.
	const over = $derived<CardBox | null>(
		!area.whole
			? box
			: placed === null
				? null
				: { ...box, left: box.left - placed.left, top: box.top - placed.top },
	);
	$effect(() => where.cover(over));
	$effect(() => () => where.cover(null));

	/** Puts the card at `next`, and keeps it there. */
	const keep = (next: CardSpot): void => {
		moved = next;
		keepSpot(memory ?? FORGETFUL, next);
	};

	/**
	 * The press going on: what it went down on, the card or "Move", where, the card's box and spot
	 * then, and whether it drags.
	 */
	let press: {
		id: number;
		on: Element | null;
		x: number;
		y: number;
		from: CardBox;
		was: CardSpot | null;
		dragging: boolean;
	} | null = null;
	/** Whether the card is being dragged now. */
	let dragging = $state(false);
	/** A drag just ended, and the click it may end with is no press. */
	let swallowNext = false;

	/** A half of a turn about the card's upright middle, from `from` degrees to `to`. */
	const turnFrames = (from: number, to: number): Keyframe[] =>
		[from, to].map((angle) => ({ transform: `perspective(800px) rotateY(${angle}deg)` }));

	// Pressed, the card turns over as a card does: away until it's edge-on, then in with its other
	// side, which shows only from that half, so that neither side ever shows the other's. Pressed
	// again before the half, it stays as it was; after it, it turns back from there. The side a press
	// asks for is kept as it's pressed, not at the half: a card that goes mid-turn, as a round ends,
	// comes back on the side the player chose.
	const turn = (): void => {
		const halfway = turning !== null && turning.to !== null;
		stopTurning();
		if (halfway) {
			keepFace(up);
			return;
		}
		const to = !up;
		keepFace(to);
		const leaf = face;
		if (leaf === undefined || lessMotion()) {
			up = to;
			return;
		}
		const away = leaf.animate(turnFrames(0, 90), {
			duration: HALF_TURN_MS,
			easing: EASE.in,
			fill: 'forwards',
		});
		turning = { motion: away, to };
		away.onfinish = () => {
			if (turning?.motion !== away) return;
			up = to;
			const back = leaf.animate(turnFrames(-90, 0), {
				duration: HALF_TURN_MS,
				easing: EASE.outCubic,
			});
			away.cancel();
			turning = { motion: back, to: null };
			back.onfinish = () => {
				if (turning?.motion === back) turning = null;
			};
		};
	};

	// "Move", for the keyboard and a gamepad: pressed, the arrows or the d-pad move the card a small
	// step each press, holding one repeating as a held key does, until Enter, A, Escape or B, another
	// press of "Move", or the focus going elsewhere, leaves it where it is. Screen readers hear it
	// start and stop.
	let moving = $state(false);
	/** What screen readers last heard of a move: nothing before the first. */
	let heard = $state<'kit.secretMoving' | 'kit.secretPlaced' | null>(null);

	const stop = (): void => {
		if (!moving) return;
		moving = false;
		heard = 'kit.secretPlaced';
	};

	const startOrStop = (event: MouseEvent): void => {
		if (moving) {
			stop();
			return;
		}
		moving = true;
		heard = 'kit.secretMoving';
		// A browser that leaves a button it clicks unfocused, as Safari, gives it the focus here, so that
		// the arrows reach it and a press elsewhere stops the move.
		(event.currentTarget as HTMLElement).focus();
	};

	const nudge = (way: Nudge): void => keep(nudged(spot, way, area));

	const ARROWS: Readonly<Record<string, Nudge>> = {
		ArrowUp: 'up',
		ArrowDown: 'down',
		ArrowLeft: 'left',
		ArrowRight: 'right',
	};

	// Taken, a key does nothing else: it neither scrolls the page nor takes the player back.
	const key = (event: KeyboardEvent): void => {
		if (!moving || event.altKey || event.ctrlKey || event.metaKey) return;
		const way = ARROWS[event.key];
		if (way !== undefined) nudge(way);
		else if (event.key === 'Escape') stop();
		else return;
		event.preventDefault();
	};

	// A gamepad's press comes to "Move" first while it has the focus (`PAD_PRESS`): while it moves,
	// the d-pad moves the card rather than the focus, and B stops it rather than take the player
	// back. A presses "Move", which stops it.
	const padMoves: Attachment<HTMLElement> = (button) => {
		const take = (event: Event): void => {
			const pressed = (event as CustomEvent<PadButton>).detail;
			if (!moving || pressed === 'a' || pressed === 'lb' || pressed === 'rb') return;
			if (pressed === 'b') stop();
			else nudge(pressed);
			event.preventDefault();
		};
		button.addEventListener(PAD_PRESS, take);
		return () => button.removeEventListener(PAD_PRESS, take);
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
		press = {
			id: event.pointerId,
			on: event.target instanceof Element ? event.target.closest('button') : null,
			x: event.clientX,
			y: event.clientY,
			from: box,
			was: moved,
			dragging: false,
		};
		follow(true);
	};

	// Dragged, the card follows the press, kept whole where it can go: past an edge, it stays against
	// it.
	const move = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		const zoom = zoomNow();
		const x = (event.clientX - press.x) / zoom;
		const y = (event.clientY - press.y) / zoom;
		if (!press.dragging) {
			if (Math.hypot(x, y) < DRAG_PX) return;
			press.dragging = true;
			dragging = true;
			// From here on, the press's events go to what it went down on, which takes presses where the
			// card's box doesn't, so that the click it ends with does too.
			press.on?.setPointerCapture(event.pointerId);
		}
		moved = spotAt({ left: press.from.left + x, top: press.from.top + y }, area);
	};

	// Let go, it stays where it is, and the device keeps it there.
	const lift = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		const dragged = press.dragging;
		press = null;
		follow(false);
		if (!dragged) return;
		dragging = false;
		swallowNext = true;
		keep(spot);
	};

	// A press the browser takes back, as for a scroll of its own, puts the card back where it was.
	const cancel = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		moved = press.was;
		press = null;
		dragging = false;
		follow(false);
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
	class={['secret', !area.whole && 'inside', moving && 'moving', dragging && 'dragging']}
	style:left="{box.left}px"
	style:top="{box.top}px"
	style:width="{box.width}px"
	style:height="{box.height}px"
	style:--card="{box.width - HANDLE}px"
	style:--handle="{HANDLE}px"
	role="group"
	onpointerdown={down}
	onclickcapture={swallow}
>
	<button
		type="button"
		class={['face', up ? 'up' : 'down']}
		aria-pressed={up}
		onclick={turn}
		bind:this={face}
	>
		<span class="said">{kit(up ? 'kit.secretUp' : 'kit.secretDown')}</span>
		{#if up}
			<span class="body">{@render children()}</span>
		{:else}
			<span class="back" aria-hidden="true">{kit('kit.secret')}</span>
		{/if}
		<span class="hint">
			<Icon icon={up ? ICONS.visibilityOff : ICONS.visibility} size={up ? 12 : 14} />
			<span class="words">{kit(up ? 'kit.secretHide' : 'kit.secretSee')}</span>
		</span>
	</button>
	<button
		type="button"
		class="move"
		aria-label={kit('kit.secretMove')}
		aria-pressed={moving}
		onclick={startOrStop}
		onkeydown={key}
		onblur={stop}
		{@attach padMoves}
	>
		<Icon icon={ICONS.openWith} size={16} />
	</button>
	<span class="heard" role="status">{heard === null ? '' : kit(heard)}</span>
</div>

<style>
	/* Over everything in the game's place but its own layers, as a question, which cover it, where
	   the player put it: placed on the screen, or in the game's place, from the place's top left, so
	   that it moves with it. A finger that drags it never scrolls the page. The card, and "Move"
	   beside its top. Only those two take a press: the rest of its box, as under "Move" beside the
	   card, lets it through to the game under it. */
	.secret {
		position: fixed;
		z-index: 20;
		box-sizing: border-box;
		display: flex;
		align-items: flex-start;
		pointer-events: none;
		touch-action: none;
		-webkit-touch-callout: none;
		user-select: none;
		-webkit-user-select: none;
	}

	.secret.inside {
		position: absolute;
	}

	/* While "Move" moves it, a dashed line around it, and "Move" lit. */
	.moving {
		outline: 2px dashed var(--ui-text);
		outline-offset: var(--ui-size-ring-offset);
	}

	.moving .move {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.dragging .face,
	.dragging .move {
		cursor: grabbing;
	}

	/* Its two presses side by side, so that a d-pad goes from one to the other: the card, which turns
	   it, and "Move" beside it. */
	.face,
	.move {
		box-sizing: border-box;
		margin: 0;
		padding: 0;
		font: inherit;
		pointer-events: auto;
		touch-action: none;
		-webkit-tap-highlight-color: transparent;
	}

	/* The card, edged as a field is, and as round as a card, lifted off what it covers. What it holds
	   never spills out of it. */
	.face {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		align-self: stretch;
		min-width: 0;
		overflow: hidden;
		border: var(--ui-size-edge) solid var(--ui-border);
		border-radius: var(--ui-radius-card);
		box-shadow: var(--ui-lift-1);
		text-align: center;
		cursor: pointer;
	}

	.dragging .face {
		box-shadow: var(--ui-lift-3);
	}

	/* Its back: the theme's two surfaces in stripes, "Secret" in their words, and how to turn it at
	   its foot, as a secondary button, lifted off the stripes. */
	.down {
		justify-content: center;
		gap: calc(var(--card) * 0.045);
		padding: var(--ui-space-2);
		background: repeating-linear-gradient(
			135deg,
			var(--ui-surface) 0 14px,
			var(--ui-raised) 14px 28px
		);
		color: var(--ui-text);
	}

	.back {
		font-size: calc(var(--card) * 0.11);
		font-weight: 700;
		line-height: 1.2;
	}

	/* Its face, in a sheet's color, with the secret in its middle. */
	.up {
		padding: var(--ui-space-1) var(--ui-space-2);
		background: var(--ui-sheet);
		color: var(--ui-text);
	}

	.body {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		align-self: stretch;
		justify-content: center;
		min-height: 0;
		line-height: 1.15;
	}

	/* Its state and its moves, for screen readers alone: the back's words, the hint and the dashed
	   line show them. */
	.said,
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* How to turn it: on its back, a secondary button under "Secret"; on its face, quiet at its foot.
	   Never under the type scale's 12 px. */
	.hint {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		box-sizing: border-box;
		max-width: 100%;
		font-size: max(12px, calc(var(--card) * 0.065));
		font-weight: 700;
		line-height: 1.2;
	}

	.down .hint {
		align-self: stretch;
		padding: var(--ui-space-1) var(--ui-space-2);
		border-radius: var(--ui-radius-button-small);
		background: var(--ui-raised);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-text);
	}

	.up .hint {
		margin-top: 3px;
		color: var(--ui-muted);
	}

	.hint .words {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* "Move": small and round beside the card's top, edged as the card is, in a sheet's color over
	   the plaza and over the game alike. */
	.move {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: calc(var(--handle) - 4px);
		height: calc(var(--handle) - 4px);
		margin-left: var(--ui-space-1);
		border: var(--ui-size-edge) solid var(--ui-border);
		border-radius: 50%;
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-text);
		cursor: grab;
	}

	/* The ring on each press, so that it says which of the two has the focus: inside the card's
	   edge, and round "Move". */
	.face:focus,
	.move:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	.move:focus {
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .face:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .move:focus:not(:focus-visible) {
		outline: none;
	}
</style>
