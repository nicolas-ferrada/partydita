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
	// A phase may fill the body's height rather than scroll, as two choices that share the screen,
	// and grow wider than the column, up to the production client's widest, within the place, as two
	// choices side by side, while the header and the foot keep the column's width.
	// What stays under the phase, as the host's "Next" from one award to the next, scrolls with it but
	// never comes in again with it, so that the focus stays on it as the phase changes.
	// Each phase opens at the top of what it scrolls in, and a fresh view of the same one keeps the
	// scroll where the player left it.
	// On a stream page, the game's line as it starts never shows, and the frame tells game-kit's
	// pieces under it, so that no first-time tip shows either. It tells them the room's audience too,
	// which they show, as its top on the game's end.
	// In streamer mode, the game's secret card shows over the screen in its corner, and where it sits
	// in the game's place rather than over the margin beside it, the frame makes room for it along the
	// place's side, or its top or foot, so that it never covers a control.
	import type { Snippet } from 'svelte';
	import { inertWhile } from '@partydita/ui';
	import Bubbles from './Bubbles.svelte';
	import { COLUMN_WIDTH, SIDE_WIDTH, WIDEST_COLUMN_WIDTH } from './column';
	import Enter from './Enter.svelte';
	import { watchVisible } from './keyboard';
	import { phaseTop } from './phaseTop';
	import type { GameCrowd } from './context';
	import { tellCrowd } from './crowd';
	import { returnFocus } from './returnFocus.svelte';
	import type { CardRoom } from './secretCorners';
	import { tellSecretPlace } from './secretPlace';
	import StartLine from './StartLine.svelte';
	import { tellOnStream } from './streamPage';
	import type { KitTranslate } from './texts';
	import Theme from './Theme.svelte';

	let {
		kit,
		live,
		onStream,
		crowd,
		enter,
		startLine = null,
		covered = false,
		header,
		foot,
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
		 * The screen is a stream page, as the game reads it of the room (`screenRoomOf`): its line as it
		 * starts never shows, nor does a first-time tip under it.
		 */
		onStream: boolean;
		/**
		 * The room's audience as everyone sees it, as the game reads it of the room (`screenRoomOf`),
		 * or null: game-kit's pieces under the frame show it, as its top on the game's end.
		 */
		crowd: GameCrowd | null;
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
		 * The foot goes beside the header and the phase rather than under them, half the place wide up
		 * to `SIDE_WIDTH`, and the column grows by as much.
		 */
		side?: boolean;
		/** The place is short: less room under the phase, which scrolls. */
		short?: boolean;
		/**
		 * The phase fills the body's height and never scrolls, with no room over it and less under it:
		 * what it holds is a column whose items can take the height (`flex: 1`).
		 */
		fill?: boolean;
		/**
		 * The phase grows wider than the column, up to `WIDEST_COLUMN_WIDTH` within the place, while
		 * the header and the foot keep the column's width. Beside a side foot, the column is the side's.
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
		 * The game's secret card (`SecretCard`), in streamer mode: over the screen in its corner, in
		 * reach and out of it with the rest of the screen, as a layer of the game's covers it.
		 */
		secret?: Snippet | undefined;
		children: Snippet;
	} = $props();

	returnFocus(() => covered);
	tellOnStream(() => onStream);
	tellCrowd(() => crowd);

	// The secret card's place, and the room it takes there.
	let place = $state<HTMLElement>();
	let cardRoom = $state.raw<CardRoom | null>(null);
	tellSecretPlace({
		place: () => place,
		take: (room) => {
			cardRoom = room;
		},
	});

	// Back at the top as another phase comes in, before it's drawn, so that what the phase brings into
	// sight as it comes, as a field it focuses, still shows.
	let body = $state<HTMLElement>();
	const toTop = phaseTop();
	$effect.pre(() => toTop(enter, body));

	// The column's width, as wide as the page sets it, and the widest the phase grows where the game
	// asks, within the room the page leaves the column (--kit-room), or the place. Each reads its
	// percentages against the place's width: wider, the column takes all of it, and its parts their
	// own, so that the page's widths mean the same for each.
	const COLUMN = `var(--kit-column, ${COLUMN_WIDTH}px)`;
	const WIDEST = `min(var(--kit-room, 100%), ${WIDEST_COLUMN_WIDTH}px)`;
	const wider = $derived(wide && !side);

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
		<div
			class="screen"
			style:padding-top={cardRoom?.edge === 'top' ? `${cardRoom.size}px` : undefined}
			style:padding-right={cardRoom?.edge === 'right' ? `${cardRoom.size}px` : undefined}
			style:padding-bottom={cardRoom?.edge === 'bottom' ? `${cardRoom.size}px` : undefined}
			style:padding-left={cardRoom?.edge === 'left' ? `${cardRoom.size}px` : undefined}
			bind:this={place}
			{@attach inertWhile(covered)}
		>
			{#if !live}
				<p class="banner" role="status">{kit('kit.reconnecting')}</p>
			{/if}
			<div
				class={{ column: true, side, wide: wider }}
				style:max-width={side ? `${COLUMN_WIDTH + SIDE_WIDTH}px` : wider ? undefined : COLUMN}
				style:--side={side ? `${SIDE_WIDTH}px` : undefined}
			>
				<header class="head" style:max-width={wider ? COLUMN : undefined}>
					{@render header()}
				</header>
				<div
					class={{ body: true, short, fill }}
					style:max-width={wider ? WIDEST : undefined}
					bind:this={body}
				>
					{#key enter}
						<Enter {fill}>{@render children()}</Enter>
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
			{#if startLine !== null && !onStream}
				<StartLine text={startLine} />
			{/if}
			{@render secret?.()}
		</div>
		{@render layers?.()}
	</div>
</Theme>

<style>
	/* As tall as the game's place, whose height it fills and never grows past: the phase scrolls in
	   it, under the header. */
	.frame {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background: linear-gradient(var(--kit-top), var(--kit-bottom));
		white-space: normal;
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
		padding: 6px 12px;
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font-weight: 700;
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

	.head {
		flex: none;
		padding: 4px 16px 8px;
	}

	.body {
		flex: 1;
		min-height: 0;
		padding: 4px 16px 24px;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.body.short {
		padding-bottom: 8px;
	}

	/* Cramped, the header steps aside, and the phase leaves less room under it, as on a short place. */
	.cramped .head {
		display: none;
	}

	.cramped .body {
		padding-bottom: 8px;
	}

	/* Filling, the phase takes the body's whole height, with no room over it and less under it, less
	   still on a short place or cramped, as the production client's. It never scrolls, not even to
	   show what takes the focus, where the browser can clip without a scroll (overflow: clip). */
	.body.fill {
		display: flex;
		flex-direction: column;
		padding: 0 16px 12px;
		overflow: hidden;
	}

	@supports (overflow: clip) {
		.body.fill {
			overflow: clip;
		}
	}

	.body.fill.short,
	.cramped .body.fill {
		padding-bottom: 6px;
	}

	/* Wider, the column takes the place's width, and each of its parts its own, centered. */
	.wide > .head,
	.wide > .body,
	.wide > .foot {
		box-sizing: border-box;
		width: 100%;
		margin-inline: auto;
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
