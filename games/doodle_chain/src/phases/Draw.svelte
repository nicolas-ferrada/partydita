<script lang="ts">
	// A drawing turn: the phrase to draw over the pad, or in streamer mode a line that says it's in
	// the secret card; the draw kit's pad, as big as the screen leaves it; and under it, or beside it
	// on a screen wider than tall, its tools, "Listo", who's done and what the room said. Each stroke, once done, and each undo, changes the
	// work, which goes as `work.ts` says. A stroke that would make the drawing more than the room
	// takes doesn't go in, and a line says to undo one. Once the time ran out, the pad takes nothing
	// more.
	import { Icon, ICONS } from '@partydita/game-kit';
	import type { Drawing, Stroke } from '@partydita/game-kit/draw/drawing';
	import DrawingPad from '@partydita/game-kit/DrawingPad';
	import DrawTools from '@partydita/game-kit/DrawTools';
	import type { DoodleChainPhaseViews } from '@partydita/protocol';
	import { untrack, type Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import Deliver from '../parts/Deliver.svelte';
	import Progress from '../parts/Progress.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { deliverableOf, mayDeliver, turnWorkOf } from '../turnWork';
	import { fits, toWire } from '../wire';

	let {
		view,
		screen,
		play,
		sending,
		note,
	}: {
		view: DoodleChainPhaseViews['draw'];
		screen: Screen;
		play: Play;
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
	let eraser = $state(false);
	// The last stroke didn't go in: the drawing is as big as the room takes.
	let full = $state(false);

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
		full = !fits(next);
		if (!full) set(next);
	};

	const undo = (): void => {
		if (ended) return;
		full = false;
		set(drawing.slice(0, -1));
	};

	const deliver = (): void => {
		if (!may) return;
		play.sound.play('tap');
		work.deliver();
	};
</script>

<div class="turn">
	{#if screen.streamerMode}
		<p class="elsewhere">
			<Icon icon={ICONS.visibilityOff} size={18} />
			<span>{play.t('draw.inCard')}</span>
		</p>
	{:else}
		<p class="phrase">
			<span class="help">{play.t('draw.help')}</span>
			<strong>{phrase}</strong>
		</p>
	{/if}
	<div class="pad">
		<DrawingPad
			{drawing}
			{ink}
			{thickness}
			{eraser}
			label={play.kit('kit.drawPad')}
			disabled={ended}
			oncommit={commit}
		/>
	</div>
	<div class="side">
		{#if full}
			<p class="full" role="status">{play.t('draw.full')}</p>
		{/if}
		<DrawTools
			kit={play.kit}
			{ink}
			{thickness}
			{eraser}
			canUndo={drawing.length > 0 && !ended}
			onink={(next) => {
				ink = next;
				eraser = false;
			}}
			onthickness={(next) => (thickness = next)}
			oneraser={(next) => (eraser = next)}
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
		box-sizing: border-box;
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: var(--ui-space-2);
		width: 100%;
		min-height: 0;
		max-width: var(--kit-piece);
		margin-inline: auto;
		padding: var(--ui-space-1) var(--ui-space-1) max(var(--ui-space-1), var(--under, 0px));
		overflow-y: auto;
		overscroll-behavior: contain;
		scroll-padding-bottom: var(--under, 0px);
	}

	/* On a screen wider than tall, as a computer's or a phone turned sideways, the rest goes beside
	   the pad, which grows: as wide as the column, the tools then sit under the header's help, which
	   the d-pad reaches from them, since a press on the pad moves its pen. Taller than the pad's
	   row, they go past its foot, and the column scrolls to them, the pad keeping to what shows. */
	@media (orientation: landscape) {
		.turn {
			display: grid;
			grid-template:
				'phrase phrase' auto
				'pad side' minmax(120px, 1fr)
				/ minmax(0, 1fr) var(--side-width);
			gap: var(--ui-space-2) var(--ui-space-4);
			max-width: none;
			--side-width: 300px;
		}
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
