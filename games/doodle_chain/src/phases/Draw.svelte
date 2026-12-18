<script lang="ts">
	// A drawing turn: the phrase to draw, or in streamer mode a line that says it's in the secret
	// card; the draw kit's pad, as big as the place leaves it; and its tools, "Listo", who's done and
	// what the room said. As the place lays it out (`layout.ts`): the phrase over the pad and the rest
	// under it, or on a place wider than tall, the phrase in one line across the top, and under it the
	// pad as tall as the place leaves it and the rest beside it; on a short place, the phrase in one
	// line. Each stroke, once done, and each undo, changes the work, which goes as `work.ts` says. A
	// stroke that would make the drawing more than the room takes doesn't go in, and a line says to
	// undo one. Once the time ran out, the pad takes nothing more.
	import { Icon, ICONS } from '@partydita/game-kit';
	import type { Drawing, Stroke } from '@partydita/game-kit/draw/drawing';
	import type { DrawTool } from '@partydita/game-kit/draw/tool';
	import DrawingPad from '@partydita/game-kit/DrawingPad';
	import DrawTools from '@partydita/game-kit/DrawTools';
	import type { DoodleChainPhaseViews } from '@partydita/protocol';
	import { untrack, type Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import Deliver from '../parts/Deliver.svelte';
	import Progress from '../parts/Progress.svelte';
	import type { DrawLayout } from '../layout';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { deliverableOf, mayDeliver, turnWorkOf } from '../turnWork';
	import { overflowOf, type Overflow, toWire } from '../wire';

	let {
		view,
		screen,
		play,
		layout,
		sending,
		note,
	}: {
		view: DoodleChainPhaseViews['draw'];
		screen: Screen;
		play: Play;
		layout: DrawLayout;
		/** The drawing is on its way. */
		sending: boolean;
		/** What the room said, drawn where it shows. */
		note: Snippet;
	} = $props();

	const work = untrack(() => turnWorkOf(play, 'drawing'));
	const done = fromStore(work);
	$effect(() => () => work.stop());
	$effect(() => {
		work.see({
			turn: view.turn,
			endsAt: view.endsAt,
			live: screen.live,
			works: screen.own !== null,
		});
	});

	const prev = $derived(screen.own?.prev);
	const phrase = $derived(prev?.kind === 'text' ? prev.text : '');

	let drawing = $state.raw<Drawing>([]);
	let ink = $state(0);
	let thickness = $state(1);
	let tool = $state<DrawTool>('pen');
	// Why the last stroke didn't go in: the drawing holds as many fills, or bytes, as the room takes.
	let full = $state<Overflow | null>(null);

	const ended = $derived(done.current.ended);
	const deliverable = $derived(
		deliverableOf({
			wire: done.current.wire,
			ready: drawing.length > 0,
			delivered: done.current.delivered,
			isIn: view.delivered.includes(screen.you),
		}),
	);
	const may = $derived(mayDeliver({ deliverable, live: screen.live, sending, ended }));

	const set = (next: Drawing): void => {
		drawing = next;
		work.change(toWire(next));
	};

	const commit = (stroke: Stroke): void => {
		if (ended) return;
		const next = [...drawing, stroke];
		full = overflowOf(next);
		if (!full) set(next);
	};

	const undo = (): void => {
		if (ended) return;
		full = null;
		set(drawing.slice(0, -1));
	};

	const deliver = (): void => {
		if (!may) return;
		play.sound.play('tap');
		work.deliver();
	};

	// The turn's height, and that of the phrase's row at its top: beside the rest, the pad's side
	// follows what the one leaves under the other.
	let tall = $state(0);
	let top = $state(0);
</script>

<div
	class={{ turn: true, beside: layout.beside, tight: layout.tight }}
	bind:clientHeight={tall}
	style:--tall={layout.beside && tall > 0 ? `${tall}px` : undefined}
	style:--top={layout.beside ? `${top}px` : undefined}
>
	{#if screen.streamerMode}
		<p class="elsewhere" bind:clientHeight={top}>
			<Icon icon={ICONS.visibilityOff} size={18} />
			<span>{play.t('draw.inCard')}</span>
		</p>
	{:else}
		<p class="phrase" bind:clientHeight={top}>
			<span class="help">{play.t('draw.help')}</span>
			<strong>{phrase}</strong>
		</p>
	{/if}
	<div class="pad">
		<DrawingPad
			{drawing}
			{ink}
			{thickness}
			{tool}
			label={play.kit('kit.drawPad')}
			disabled={ended}
			oncommit={commit}
		/>
	</div>
	<div class="side">
		{#if full}
			<p class="full" role="status">{play.t(full === 'fills' ? 'draw.fullFills' : 'draw.full')}</p>
		{/if}
		<DrawTools
			kit={play.kit}
			bind:ink
			bind:thickness
			bind:tool
			canUndo={drawing.length > 0 && !ended}
			onundo={undo}
		/>
		<Deliver {play} isIn={deliverable.isIn} {ended} disabled={!may} ondeliver={deliver} />
		{@render note()}
		<Progress {view} {play} />
	</div>
</div>

<style>
	/* A column the height of the place, the pad taking what the rest leaves, and the rest under it.
	   Where that's less than the pad's least, as at 200% zoom, the column scrolls within itself,
	   since the frame that it fills never scrolls; it does so too out from under streamer mode's
	   secret card (--under). Its padding keeps the focus rings in it. */
	.turn {
		--foot-room: max(var(--ui-space-1), var(--under, 0px));
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-2);
		width: 100%;
		min-height: 0;
		max-width: var(--kit-piece);
		margin-inline: auto;
		padding: var(--ui-space-1) var(--ui-space-1) var(--foot-room);
		overflow-y: auto;
		overscroll-behavior: contain;
		scroll-padding-bottom: var(--under, 0px);
	}

	/* Beside, the phrase in one line across the top, over the pad and the rest, and under it, the pad
	   on the left, as tall as the turn (--tall) leaves it within its padding, under the phrase's row
	   (--top) and the gap after it, or as wide as the tools leave it, and on the right the rest,
	   which sit under the header's help: the d-pad reaches it from them, since a press on the pad
	   moves its pen. Taller than the pad, they go past its foot, and the column scrolls to them, the
	   pad keeping its size; it keeps it too under streamer mode's secret card, which sits over the
	   rest unless the player moves it, and the column scrolls the pad's foot out from under it then. */
	.turn.beside {
		--side-width: 300px;
		--row-gap: var(--ui-space-2);
		display: grid;
		grid-template:
			'phrase phrase' auto
			'pad side' 1fr
			/ max(
				120px,
				min(
					var(--tall, 0px) - 2 * var(--ui-space-1) - var(--top, 0px) - var(--row-gap),
					100% - var(--side-width) - var(--ui-space-4)
				)
			)
			var(--side-width);
		align-content: start;
		justify-content: center;
		gap: var(--row-gap) var(--ui-space-4);
		max-width: none;
	}

	/* Tight, less room between the parts, so that the pad keeps the height; beside, the pad's side
	   takes the room under the phrase's row off with it (--row-gap). */
	.turn.tight,
	.tight .side {
		--row-gap: var(--ui-space-1);
		row-gap: var(--row-gap);
	}

	p {
		margin: 0;
	}

	/* The phrase to draw, big, after what to do with it. */
	.phrase {
		display: flex;
		flex-direction: column;
		grid-area: phrase;
		align-items: center;
		color: var(--ui-text);
		text-align: center;
		overflow-wrap: anywhere;
	}

	.help {
		font: var(--ui-text-small);
	}

	.phrase strong {
		font: var(--ui-text-subheading);
	}

	/* Tight or beside, what to do and the phrase share a line, which a long phrase wraps under it:
	   the phrase is never cut, since it's what the player draws. */
	.tight .phrase,
	.beside .phrase {
		flex-flow: row wrap;
		justify-content: center;
		align-items: baseline;
		column-gap: var(--ui-space-1);
	}

	/* In streamer mode, where the phrase would be: that it's in the secret card. */
	.elsewhere {
		display: flex;
		grid-area: phrase;
		align-items: center;
		align-self: center;
		justify-self: center;
		gap: var(--ui-space-2);
		padding: var(--ui-space-2) var(--ui-space-4);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-surface);
		color: var(--ui-text);
		font: var(--ui-text-label);
		text-align: center;
	}

	/* Never so small that the paper can't be drawn on, nor so big that, zoomed in, it can't show
	   whole above the secret card. */
	.pad {
		flex: 1;
		grid-area: pad;
		min-height: 120px;
	}

	/* Beside, as tall as it's wide, whatever room the column leaves at its foot. */
	.beside .pad {
		align-self: start;
		aspect-ratio: 1;
	}

	.side {
		display: flex;
		flex-direction: column;
		grid-area: side;
		gap: var(--ui-space-2);
	}

	.full {
		color: var(--ui-text);
		font: var(--ui-text-small);
		text-align: center;
	}
</style>
