<script lang="ts">
	// The demo's game, as a game's drawing turn would show: the pad, as big as the stage leaves it, the
	// tools under it, and a line with what the drawing weighs as it would be sent, beside a button that
	// draws it again stroke by stroke, as a game's reveal would. What's drawn stays on the device.
	import type { GameTexts, GameTranslate, KitTranslate } from '@partydita/game-kit';
	import { type Drawing, pointCount } from '@partydita/game-kit/draw/drawing';
	import { encodeDrawing } from '@partydita/game-kit/draw/encode';
	import { planReplay, replayAt } from '@partydita/game-kit/draw/replay';
	import DrawingPad from '@partydita/game-kit/DrawingPad';
	import DrawTools from '@partydita/game-kit/DrawTools';
	import IconButton from '@partydita/game-kit/IconButton';
	import { ICONS } from '@partydita/game-kit/icons';
	import Theme from '@partydita/game-kit/Theme';

	let { kit, t }: { kit: KitTranslate; t: GameTranslate<GameTexts> } = $props();

	// The longest a replay takes, about a step of a game's reveal.
	const REPLAY_MS = 4000;

	let drawing = $state.raw<Drawing>([]);
	let ink = $state(0);
	let thickness = $state(1);
	let eraser = $state(false);
	// The drawing as the replay shows it, while it plays.
	let replaying = $state.raw<Drawing | undefined>();
	let frame = 0;

	const bytes = $derived(encodeDrawing(drawing).length);

	function replay(): void {
		cancelAnimationFrame(frame);
		const plan = planReplay(drawing, REPLAY_MS);
		const start = performance.now();
		const step = (now: number): void => {
			const ms = now - start;
			if (ms >= plan.length) {
				replaying = undefined;
				return;
			}
			replaying = replayAt(plan, ms);
			frame = requestAnimationFrame(step);
		};
		frame = requestAnimationFrame(step);
	}

	$effect(() => () => cancelAnimationFrame(frame));
</script>

<Theme>
	<div class="drawing-demo">
		<div class="pad">
			<DrawingPad
				drawing={replaying ?? drawing}
				{ink}
				{thickness}
				{eraser}
				label={kit('kit.drawPad')}
				disabled={replaying !== undefined}
				oncommit={(stroke) => (drawing = [...drawing, stroke])}
			/>
		</div>
		<DrawTools
			{kit}
			{ink}
			{thickness}
			{eraser}
			canUndo={drawing.length > 0 && replaying === undefined}
			onink={(next) => {
				ink = next;
				eraser = false;
			}}
			onthickness={(next) => (thickness = next)}
			oneraser={(next) => (eraser = next)}
			onundo={() => (drawing = drawing.slice(0, -1))}
		/>
		<div class="readout">
			<p>{t('readout', { strokes: drawing.length, points: pointCount(drawing), bytes })}</p>
			<IconButton
				icon={ICONS.replay}
				label={t('replay')}
				disabled={drawing.length === 0}
				onclick={replay}
			/>
		</div>
	</div>
</Theme>

<style>
	.drawing-demo {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		height: 100%;
		max-width: 520px;
		margin: 0 auto;
		padding: var(--ui-space-2);
		box-sizing: border-box;
	}

	.pad {
		flex: 1;
		min-height: 0;
	}

	.readout {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-2);
		color: var(--ui-text);
		font: var(--ui-text-small);
	}

	.readout p {
		margin: 0;
	}
</style>
