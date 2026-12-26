<script lang="ts">
	// A game's screen as the production client frames it: on the background's gradient and its
	// bubbles, a column as wide as a phone and no wider than reads well on a computer, its header
	// fixed at the top and its phase under it, which scrolls on its own and comes in again as `enter`
	// changes. While the room opens again, a banner says so over it all. The game's line as it starts
	// shows over the header for a few seconds, and a game's own layers, such as a question or a sheet,
	// over everything, which takes no tap or focus meanwhile.
	// A game's foot, as its keyboard or a bar, stays fixed under the phase, out of what scrolls, or
	// beside the header and the phase, at their right, as keys on a phone turned sideways, drawn smaller
	// where it's taller than the place, never cut. On a short place, the phase leaves less room under
	// it, as the production client's short screen does. While the player types where the visible part
	// of the page is too short for it all, as on a phone turned sideways with its keyboard open, the
	// header steps aside, and the phase and the foot have what the keyboard leaves.
	// On a computer, a phase shorter than its place sits in the middle of the height under the header,
	// with its foot right under it, so that what closes it is never a screen away from what it closes,
	// unless the game keeps the foot at the place's foot, as keys; a phone keeps the foot where a
	// thumb is, and the phase at the top.
	// A phase may fill the body's height rather than scroll, as two choices that share the screen,
	// or only on a phone, where it fills to sit in the middle of the height, as a card, which a
	// computer gives every phase; and it may grow wider than the column, up to the production
	// client's widest, within the place, as two choices side by side, while the header and the foot
	// keep the column's width; on a computer, the header grows with it, as the founder's design boards
	// draw two choices under it. A piece of the phase may ask for its whole height on a computer, as
	// the game's end, which lays itself out in it, as tall as what it holds up to the place's height,
	// and scrolls within itself, the body scrolling it only where it needs more.
	// What stays under the phase, as the host's "Next" from one award to the next, scrolls with it but
	// never comes in again with it, so that the focus stays on it as the phase changes.
	// Each phase opens at the top of what it scrolls in, and a fresh view of the same one keeps the
	// scroll where the player left it. Where it scrolls with no control in it, as in the audience,
	// what it scrolls in takes the focus itself, for the keyboard and a gamepad to scroll it.
	// The frame tells game-kit's pieces under it the room's audience, which they show, as its top on
	// the game's end, whether the app offers sharing the game's result, as its "Share" there,
	// playing it again, as its "Play again", and the app's card that asks whether the player plays
	// with their family, which the end draws after its actions.
	// In streamer mode, the game's secret card floats over the screen wherever the player puts it, and
	// covers what they choose; while it covers the foot of the part that scrolls, the phase gets room
	// at its foot to scroll its last controls out from under it, where the focus brings them too,
	// and none otherwise.
	// The part that scrolls tells its height to what's in it (--kit-body), so that a phase on a phone
	// may size its largest piece to what the rest leaves, as a drawing over its field.
	// Its paddings are the theme's, a phone's or a computer's as the page is laid out.
	import type { Snippet } from 'svelte';
	import { inertWhile, reachWhileScrolling } from '@partydita/ui';
	import { tellAgain, type AskAgain } from './again';
	import Bubbles from './Bubbles.svelte';
	import { COLUMN_WIDTH, SIDE_WIDTH, WIDEST_COLUMN_WIDTH } from './column';
	import Enter from './Enter.svelte';
	import { tellFamily, type FamilyCard } from './family';
	import { watchVisible } from './keyboard';
	import { phaseTop } from './phaseTop';
	import type { GameCrowd } from './context';
	import { tellCrowd } from './crowd';
	import { returnFocus } from './returnFocus.svelte';
	import { tellSecretPlace } from './secretPlace';
	import { roomUnder } from './secretRoom';
	import type { CardBox } from './secretSpot';
	import { tellShare, type ShareResult } from './share';
	import StartLine from './StartLine.svelte';
	import type { KitTranslate } from './texts';
	import Theme from './Theme.svelte';
	import { tellWholeHeight, wholeHeightAsks } from './wholeHeight';

	let {
		kit,
		live,
		crowd,
		share,
		again,
		family,
		enter,
		startLine = null,
		covered = false,
		header,
		foot,
		pinned = false,
		side = false,
		short = false,
		fill = false,
		wide = false,
		layers,
		after,
		secret,
		children,
	}: {
		kit: KitTranslate;
		/** The room is live: while it opens again, the banner shows. */
		live: boolean;
		/**
		 * The room's audience as everyone sees it, as the game reads it of the room (`screenRoomOf`),
		 * or null: game-kit's pieces under the frame show it, as its top on the game's end.
		 */
		crowd: GameCrowd | null;
		/**
		 * Sharing the game's result as an image, as the app offers it in the game's context
		 * (`GameContext.share`), or undefined where it doesn't: game-kit's end under the frame shows
		 * "Share" where it's offered.
		 */
		share?: ShareResult | undefined;
		/**
		 * "Play again", as the app offers it in the game's context (`GameContext.again`), or undefined
		 * where the room wouldn't take it: game-kit's end under the frame shows it to whoever may send it.
		 */
		again?: AskAgain | undefined;
		/**
		 * The app's card that asks whether the player plays with their family, as it offers it in the
		 * game's context (`GameContext.family`), or undefined where it offers none: game-kit's end under
		 * the frame draws it after its actions while it shows.
		 */
		family?: FamilyCard | undefined;
		/** What the phase comes in again on, as its phase, its round and its runoff. */
		enter: string;
		/** The game's line as it starts, while it shows, or null. */
		startLine?: string | null;
		/** A layer of the game's own shows over the screen, which takes nothing meanwhile. */
		covered?: boolean;
		header: Snippet;
		/** Under the phase, fixed as it scrolls, as a keyboard or a bar, in the phases that have one. */
		foot?: Snippet | undefined;
		/**
		 * The foot keeps to the place's foot on a computer too, as keys do, the phase in the middle of
		 * what it leaves, rather than coming right under a phase shorter than the place.
		 */
		pinned?: boolean;
		/**
		 * The foot goes beside the header and the phase rather than under them, half the place wide up
		 * to `SIDE_WIDTH`, and the column grows by as much.
		 */
		side?: boolean;
		/** The place is short: less room under the phase, which scrolls. */
		short?: boolean;
		/**
		 * The phase fills the body's height and never scrolls, with no room over it and less under it:
		 * what it holds is a column whose items can take the height (`flex: 1`). In the middle
		 * (`'middle'`), it fills only on a phone, where it does so to sit in the middle of the height,
		 * as a card: a computer puts every phase there, with what stays under it right under it.
		 */
		fill?: boolean | 'middle';
		/**
		 * The phase grows wider than the column, up to `WIDEST_COLUMN_WIDTH` within the place, while
		 * the header and the foot keep the column's width, but on a computer, where the header grows
		 * with it. Beside a side foot, the column is the side's.
		 */
		wide?: boolean;
		/** The game's own layers, over the screen. */
		layers?: Snippet;
		/**
		 * Under the phase, in what scrolls, but drawn once rather than coming in again as the phase
		 * changes: a control the next phase keeps, which keeps the focus.
		 */
		after?: Snippet | undefined;
		/**
		 * The game's secret card (`SecretCard`), in streamer mode: over the screen where the player
		 * puts it, in reach and out of it with the rest of the screen, as a layer of the game's covers it.
		 */
		secret?: Snippet | undefined;
		children: Snippet;
	} = $props();

	returnFocus(() => covered);
	tellCrowd(() => crowd);
	tellShare(() => share);
	tellAgain(() => again);
	tellFamily(() => family);

	// Whether a piece of the phase holds its whole height, which only a computer's styles give it.
	let whole = $state(false);
	tellWholeHeight(
		wholeHeightAsks((holding) => {
			whole = holding;
		}),
	);

	// The secret card's place, and where the card sits over it, which it tells.
	let place = $state<HTMLElement>();
	let card = $state.raw<CardBox | null>(null);
	tellSecretPlace({
		place: () => place,
		cover: (box) => {
			card = box;
		},
	});

	// Back at the top as another phase comes in, before it's drawn, so that what the phase brings into
	// sight as it comes, as a field it focuses, still shows.
	let body = $state<HTMLElement>();
	let bodyHeight = $state<number>();
	const toTop = phaseTop();
	$effect.pre(() => toTop(enter, body));

	// Where the part that scrolls is in the place, from its top left, read only while a card shows, as
	// it changes size: the header, the foot or the place changing changes it too. Its padding, which
	// the room below changes, is within its box, which stays. While the card shows, a computer's phase
	// fills the height rather than sitting in its middle (below), so the box stays put as the room grows.
	let scrolls = $state.raw<CardBox | null>(null);
	const carded = $derived(card !== null);
	$effect(() => {
		const node = body;
		if (!carded || node === undefined) return;
		const measure = (): void => {
			scrolls = {
				left: node.offsetLeft,
				top: node.offsetTop,
				width: node.offsetWidth,
				height: node.offsetHeight,
			};
		};
		measure();
		const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
		sizes?.observe(node, { box: 'border-box' });
		return () => sizes?.disconnect();
	});

	// The room the phase leaves at its foot while the card covers it.
	const under = $derived(card !== null && scrolls !== null ? roomUnder(card, scrolls) : 0);

	// The column's width, as wide as the page sets it, and the widest the phase grows where the game
	// asks, within the room the page leaves the column (--kit-room), or the place. Each reads its
	// percentages against the place's width: wider, the column takes all of it, and its parts their
	// own, so that the page's widths mean the same for each.
	const COLUMN = `var(--kit-column, ${COLUMN_WIDTH}px)`;
	const WIDEST = `min(var(--kit-room, 100%), ${WIDEST_COLUMN_WIDTH}px)`;
	const WITH_SIDE = `min(var(--kit-room, 100%), ${COLUMN_WIDTH + SIDE_WIDTH}px)`;
	const wider = $derived(wide && !side);
	const filling = $derived(fill !== false);

	// Beside the rest, the foot is as tall as the place, and what it holds, taller, is drawn smaller to
	// fit, from its foot, as the production client fits its keys.
	let room = $state<number>();
	let natural = $state<number>();
	const fit = $derived(
		side && room !== undefined && natural !== undefined && natural > room ? room / natural : 1,
	);

	// The screen is cramped while the player types in it (keyboard.ts).
	let cramped = $state(false);
	const watch = (node: HTMLElement): (() => void) =>
		watchVisible(node, (visible) => {
			cramped = visible.cramped;
		});
</script>

<Theme>
	<div class={{ frame: true, cramped }} {@attach watch}>
		<Bubbles />
		<!-- Out of reach while a layer covers it, by hand where the browser has no inert. -->
		<div class="screen" bind:this={place} {@attach inertWhile(covered)}>
			{#if !live}
				<p class="banner" role="status">{kit('kit.reconnecting')}</p>
			{/if}
			<div
				class={{ column: true, side, wide: wider, follows: foot !== undefined && !pinned }}
				style:max-width={side ? WITH_SIDE : wider ? undefined : COLUMN}
				style:--side={side ? `${SIDE_WIDTH}px` : undefined}
			>
				<header
					class="head"
					style:--narrow={wider ? COLUMN : undefined}
					style:--widest={wider ? WIDEST : undefined}
				>
					{@render header()}
				</header>
				<div
					class={{ body: true, short, fill: filling, middle: fill === 'middle', whole, carded }}
					style:max-width={wider ? WIDEST : undefined}
					style:--under={under > 0 ? `${under}px` : undefined}
					style:--kit-body={bodyHeight ? `${bodyHeight}px` : undefined}
					bind:this={body}
					bind:clientHeight={bodyHeight}
					{@attach reachWhileScrolling}
				>
					{#key enter}
						<Enter fill={filling}>{@render children()}</Enter>
					{/key}
					{@render after?.()}
				</div>
				{#if foot}
					<div class="foot" style:max-width={wider ? COLUMN : undefined} bind:clientHeight={room}>
						<div
							class="fit"
							bind:offsetHeight={natural}
							style:transform={fit < 1 ? `scale(${fit})` : undefined}
						>
							{@render foot()}
						</div>
					</div>
				{/if}
			</div>
			{#if startLine !== null}
				<StartLine text={startLine} />
			{/if}
			{@render secret?.()}
		</div>
		{@render layers?.()}
	</div>
</Theme>

<style>
	/* As tall as the game's place, whose height it fills and never grows past: the phase scrolls in
	   it, under the header. Its paddings are a phone's, or a computer's where the page is laid out
	   for one: over the header, at the sides, and under the phase. */
	.frame {
		--pad-top: var(--ui-space-4);
		--pad-side: var(--ui-space-4);
		--pad-foot: var(--ui-space-5);
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background: var(--ui-sky);
		white-space: normal;
	}

	:global(html[data-layout='computer']) .frame {
		--pad-top: var(--ui-space-6);
		--pad-side: var(--ui-space-7);
		--pad-foot: var(--ui-space-6);
	}

	/* A phone turned sideways has little height: less room over the header and under the phase, and at
	   the sides, where the app's buttons already keep the column off the screen's edges. */
	:global(html[data-sideways]) .frame {
		--pad-top: var(--ui-space-2);
		--pad-side: var(--ui-space-2);
		--pad-foot: var(--ui-space-2);
	}

	.screen {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}

	.banner {
		margin: 0;
		padding: var(--ui-space-2) var(--ui-space-3);
		background: var(--ui-primary);
		color: var(--ui-ink);
		font: var(--ui-text-label);
		text-align: center;
	}

	.column {
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		width: 100%;
		min-height: 0;
		margin: 0 auto;
	}

	/* 12 px between the header and the phase, the header's 8 and the phase's 4. */
	.head {
		flex: none;
		padding: var(--pad-top) var(--pad-side) var(--ui-space-2);
	}

	/* Under the phase, its padding, or the room the secret card over its foot asks (--under). A control
	   the focus scrolls into sight stops clear of the card, rather than at the foot under it. Never
	   sideways: a beat that grows past the column is cut there, with no scrollbar while it beats. */
	.body {
		flex: 1;
		min-height: 0;
		padding: var(--ui-space-1) var(--pad-side) max(var(--pad-foot), var(--under, 0px));
		overflow-x: hidden;
		overflow-y: auto;
		scroll-padding-bottom: var(--under, 0px);
		overscroll-behavior: contain;
	}

	/* There, a game that plays this one as a round may put its banner in the header's own row, which it
	   says (data-beside), whose width it tells (--kit-beside); or over it, as tall as it tells (--kit-over), where a side foot
	   leaves the header half the width. */
	:global(html[data-sideways]) .head {
		padding-bottom: var(--ui-space-1);
		padding-left: calc(var(--pad-side) + var(--kit-beside, 0px));
	}

	:global(html[data-sideways]) .side .head {
		padding-top: calc(var(--pad-top) + var(--kit-over, 0px));
		padding-left: var(--pad-side);
	}

	.body.short {
		padding-bottom: max(var(--ui-space-2), var(--under, 0px));
	}

	/* Where it takes the focus itself, as a long phase in the audience, with no control to stop on:
	   ringed inside, since the frame cuts what goes past its edges. */
	.body:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	:global(html:not([data-gamepad])) .body:focus:not(:focus-visible) {
		outline: none;
	}

	/* Cramped, the header steps aside, and the phase leaves less room under it, as on a short place. */
	.cramped .head {
		display: none;
	}

	.cramped .body {
		padding-bottom: max(var(--ui-space-2), var(--under, 0px));
	}

	/* Filling, the phase takes the body's whole height, with no room over it and less under it, less
	   still on a short place or cramped, as the production client's. It never scrolls, not even to
	   show what takes the focus, where the browser can clip without a scroll (overflow: clip). */
	.body.fill {
		display: flex;
		flex-direction: column;
		padding: 0 var(--pad-side) var(--ui-space-3);
		overflow: hidden;
	}

	@supports (overflow: clip) {
		.body.fill {
			overflow: clip;
		}
	}

	.body.fill.short,
	.cramped .body.fill {
		padding-bottom: var(--ui-space-2);
	}

	/* On a computer, a phase shorter than its place sits in the middle of the height under the header,
	   as much room over it as under it, and its foot right under it, the room under the foot then;
	   taller, it takes what the header and the foot leave, and scrolls, as on a phone. A pinned foot
	   keeps to the place's foot, the phase in the middle of what it leaves. A phase that fills takes
	   the height as on a phone, but for one that fills only to sit in the middle, which gets it here
	   as any other. Beside a side foot, and while the player types on a cramped screen, as on a
	   phone. Its auto margins come to nothing where it's taller, so that its top never goes out of
	   reach. While streamer mode's secret card shows, the phase fills the height as on a phone: in the
	   middle, a short phase's last controls could sit under the card with nothing to scroll them out
	   from under it, and making room where it sits would move it. */
	:global(html[data-layout='computer'])
		.frame:not(.cramped)
		.column:not(.side)
		> .body:not(.fill):not(.carded),
	:global(html[data-layout='computer'])
		.frame:not(.cramped)
		.column:not(.side)
		> .body.middle:not(.carded) {
		flex: 0 1 auto;
		margin-block: auto;
	}

	:global(html[data-layout='computer']) .frame:not(.cramped) .column.follows:not(.side) > .body {
		margin-bottom: 0;
	}

	:global(html[data-layout='computer']) .frame:not(.cramped) .column.follows:not(.side) > .foot {
		margin-bottom: auto;
	}

	/* Filling only to sit in the middle, on a computer it scrolls and is padded as any phase. */
	:global(html[data-layout='computer']) .body.fill.middle {
		display: block;
		padding: var(--ui-space-1) var(--pad-side) max(var(--pad-foot), var(--under, 0px));
		overflow-x: hidden;
		overflow-y: auto;
	}

	/* A phase whose piece asks for its whole height (wholeHeight.ts), as the game's end, takes on a
	   computer as much of the body's as what it holds needs, and no more than the body has: a column
	   whose items take the height in their turn and scroll within themselves where it runs short.
	   Shorter than even what it can't scroll within, it goes past the body's foot, which scrolls it.
	   On a phone, it scrolls as any phase. */
	:global(html[data-layout='computer']) .body.whole {
		display: flex;
		flex-direction: column;
	}

	:global(html[data-layout='computer']) .body.whole > :global(.enter) {
		display: flex;
		flex: 1 1 auto;
		flex-direction: column;
		min-height: 0;
	}

	/* Wider, the column takes the place's width, and each of its parts its own, centered. */
	.wide > .head,
	.wide > .body,
	.wide > .foot {
		box-sizing: border-box;
		width: 100%;
		margin-inline: auto;
	}

	/* The header keeps the column's width, or on a computer grows with the phase, so that what the
	   phase draws first, as the table's row, lines up under it. */
	.wide > .head {
		max-width: var(--narrow);
	}

	:global(html[data-layout='computer']) .wide > .head {
		max-width: var(--widest);
	}

	/* As tall as what the game puts in it, with its own padding: the body gives up the height. */
	.foot {
		flex: none;
	}

	/* Beside: the header over the phase on the left, and the foot on the right, half the place wide up
	   to its widest, all of its height, what it holds at its foot. */
	.column.side {
		display: grid;
		grid-template-columns: minmax(0, 1fr) min(50%, var(--side));
		grid-template-rows: auto minmax(0, 1fr);
	}

	.side .head {
		grid-area: 1 / 1;
	}

	.side .body {
		grid-area: 2 / 1;
	}

	.side .foot {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		grid-area: 1 / 2 / 3 / 3;
		min-height: 0;
		overflow: hidden;
	}

	/* Its own height, which it keeps however small it's drawn. */
	.side .fit {
		flex: none;
		transform-origin: bottom center;
	}
</style>
