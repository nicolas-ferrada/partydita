<script lang="ts">
	// An action game's stage, the whole place its game gives it: a square, in its middle and as big as
	// the place allows, with empty bands along its other sides, and a slot for what the game shows
	// beside its play, as a strip of hearts: under the square, as long as the place is wide, on an
	// upright phone, and at its right on a phone turned sideways or a computer (`stageLayout.ts`). The
	// whole place is the game's one button (`oneButton.ts`), and a finger on it neither scrolls nor
	// zooms the page, so it holds nothing to press of its own: the game's other controls go outside it.
	// As it shows, it takes the focus where nothing has it, so that the keys work at once, and never
	// from anything that has it.
	// Each new `shake` swings the square, and nothing does with less motion asked for (`Shake`).
	// What a game draws in it flashes three times a second at most, so that it never risks a seizure
	// (WCAG 2.3.1), and says nothing by its sound alone.
	import type { ServerClock } from '@partydita/core';
	import type { Snippet } from 'svelte';
	import { listenOneButton, type ButtonInput } from './oneButton';
	import Shake from './Shake.svelte';
	import { SIDE_GAP, SIDE_SLOT, sideAt, stageLayout, type SideAt } from './stageLayout';

	let {
		label,
		clock,
		onInput,
		shake = null,
		sideSize = SIDE_SLOT,
		side,
		children,
	}: {
		/** What the stage is, for screen readers, in the game's words: what to press, and when. */
		label: string;
		/** The server's clock, which each input's `serverTime` is read on. */
		clock: ServerClock;
		/** Takes each input of the one button, in order. */
		onInput: (input: ButtonInput) => void;
		/** Each new value shakes the square once; null shakes nothing. */
		shake?: unknown;
		/**
		 * How thick the slot is, in CSS pixels, or how thick what goes in it needs it, by where it is and
		 * how long.
		 */
		sideSize?: number | ((at: SideAt, long: number) => number);
		/**
		 * What goes in the slot, given where the slot is, under the square or beside it, and how long, in
		 * CSS pixels, to line itself up along it: as long as the place is wide under the square, and as the
		 * square's side beside it. No slot when left out.
		 */
		side?: Snippet<[SideAt, number]>;
		/** What the game draws in the square, given its side in CSS pixels. */
		children: Snippet<[number]>;
	} = $props();

	let width = $state(0);
	let height = $state(0);
	const at = $derived(sideAt(width, height));
	const thick = $derived(
		typeof sideSize === 'number' ? sideSize : sideSize(at, at === 'below' ? width : height),
	);
	const layout = $derived(stageLayout(width, height, side ? thick : 0, SIDE_GAP));
	const long = $derived(at === 'below' ? width : layout.size);

	// The clock and the handler are read as each input comes, so that new ones never start the button
	// over, which would drop a press under way.
	const button = (stage: HTMLElement): (() => void) => {
		const stop = listenOneButton(stage, {
			clock: { now: () => clock.now() },
			onInput: (input) => onInput(input),
		});
		const page = stage.ownerDocument;
		if (page.activeElement === null || page.activeElement === page.body) {
			stage.focus({ preventScroll: true });
		}
		return stop;
	};
</script>

<div
	class="stage"
	role="button"
	tabindex="0"
	aria-label={label}
	bind:clientWidth={width}
	bind:clientHeight={height}
	{@attach button}
>
	<div
		class={['play', at]}
		style:--size="{layout.size}px"
		style:--thick="{thick}px"
		style:--long="{long}px"
	>
		<Shake trigger={shake}>
			<div class="square">{@render children(layout.size)}</div>
		</Shake>
		{#if side}
			<div class="side">{@render side(at, long)}</div>
		{/if}
	</div>
</div>

<style>
	/* The place it's given, whole: a press anywhere on it counts, even beside the square. */
	.stage {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		min-width: 0;
		min-height: 0;
		overflow: hidden;
		touch-action: none;
		-webkit-tap-highlight-color: transparent;
		-webkit-touch-callout: none;
		-webkit-user-select: none;
		user-select: none;
	}

	/* Its ring inside its edges, which what holds it may cut. A click or a tap shows none, and the
	   keyboard and a gamepad do, as on every button. */
	.stage:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	:global(html:not([data-gamepad])) .stage:focus:not(:focus-visible) {
		outline: none;
	}

	.play {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.below {
		flex-direction: column;
	}

	.square {
		position: relative;
		width: var(--size);
		height: var(--size);
		overflow: hidden;
	}

	.side {
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.below .side {
		width: var(--long);
		height: var(--thick);
	}

	.beside .side {
		width: var(--thick);
		height: var(--long);
	}
</style>
