<script lang="ts">
	// The secret card, which a game draws in streamer mode, in its frame's `secret`: what would break
	// the game if a viewer saw it, as the player's word, in one small card on their own screen, where
	// they put it for a streamer's webcam to cover it. Face down, it shows only "Secret" and how to
	// turn it, and its content isn't on the page at all, for screen readers either; a press turns it
	// up, and another down, and it turns down by itself as the game says. It floats over the game,
	// over the margin beside the game's place too where there's one, as on a computer, and goes
	// wherever it's dragged, whole on the screen; "Move" moves it by the arrows or the d-pad, for the
	// keyboard and a gamepad. The device keeps where it is, the same for every game (`secretSpot.ts`).
	import { untrack, type Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { PAD_PRESS, type PadButton } from '@partydita/ui';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import { FORGETFUL, type GameMemory } from './memory';
	import {
		cardArea,
		cardBox,
		keepSpot,
		nudged,
		spotAt,
		spotIn,
		type CardBox,
		type CardSize,
		type CardSpot,
		type Nudge,
	} from './secretSpot';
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
		 * Where the device keeps the card's spot: game-kit's memory (`GameContext.kitMemory`), the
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

	const where = secretPlaceOf();
	let spot = $state.raw<CardSpot>(spotIn(untrack(() => memory) ?? FORGETFUL));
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

	// The screen and the game's place, as they are now: where the card can go, and its size, follow
	// them. Drawn to HTML, there's no screen, and the card takes its smallest size.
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

	const area = $derived(cardArea(screen, placed));
	const box = $derived(cardBox(spot, area));

	/** Puts the card at `next`, and keeps it there. */
	const keep = (next: CardSpot): void => {
		spot = next;
		keepSpot(memory ?? FORGETFUL, next);
	};

	let card = $state<HTMLElement>();
	/** The press going on: where it went down, the card's box and spot then, and whether it drags. */
	let press: {
		id: number;
		x: number;
		y: number;
		from: CardBox;
		was: CardSpot;
		dragging: boolean;
	} | null = null;
	/** Whether the card is being dragged now. */
	let dragging = $state(false);
	/** A drag just ended, and the click it may end with is no press. */
	let swallowNext = false;

	const turn = (): void => {
		up = !up;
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
			if (!moving || pressed === 'a') return;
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
			x: event.clientX,
			y: event.clientY,
			from: box,
			was: spot,
			dragging: false,
		};
		follow(true);
	};

	// Dragged, the card follows the press, kept whole where it can go: past an edge, it stays against
	// it.
	const move = (event: PointerEvent): void => {
		if (press === null || event.pointerId !== press.id) return;
		const x = event.clientX - press.x;
		const y = event.clientY - press.y;
		if (!press.dragging) {
			if (Math.hypot(x, y) < DRAG_PX) return;
			press.dragging = true;
			dragging = true;
			// From here on, the press's events go to the card, so that the click it ends with does too.
			card?.setPointerCapture(event.pointerId);
		}
		spot = spotAt({ left: press.from.left + x, top: press.from.top + y }, area);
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
		spot = press.was;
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
	class={[
		'secret',
		!area.whole && 'inside',
		up && 'up',
		moving && 'moving',
		dragging && 'dragging',
	]}
	style:left="{box.left}px"
	style:top="{box.top}px"
	style:width="{box.width}px"
	style:height="{box.height}px"
	style:--card="{box.width}px"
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
		<Icon icon={ICONS.openWith} size={18} />
	</button>
	<span class="heard" role="status">{heard === null ? '' : kit(heard)}</span>
</div>

<style>
	/* Over everything in the game's place but its own layers, as a question, which cover it, where
	   the player put it: placed on the screen, or in the game's place, from the place's top left, so
	   that it moves with it. A finger that drags it never scrolls the page. Its back in the game's
	   pink and lilac, as a card's back, with dark words; its face dark, with the secret in white. */
	.secret {
		position: fixed;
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

	.secret.inside {
		position: absolute;
	}

	/* While "Move" moves it, a dashed line around it, and "Move" lit. */
	.moving {
		outline: 2px dashed #fff;
		outline-offset: 3px;
	}

	.moving .move {
		background: rgb(255 255 255 / 35%);
		opacity: 1;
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
