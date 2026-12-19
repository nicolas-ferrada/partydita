<script lang="ts">
	// The tools beside a drawing pad: the inks in a row, each a swatch of its color named for screen
	// readers; then the pen's thicknesses, each a dot of its width, the eraser, the bucket, and undo.
	// The ink, the thickness and the eraser or the bucket picked show pressed, as `draw/tool.ts` says
	// they follow one another: an ink puts the eraser down and keeps the bucket, in that ink.
	import { INKS, THICKNESSES } from './draw/drawing';
	import { type DrawTool, toolAfterInk, toolAfterPress, toolAfterThickness } from './draw/tool';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';
	import type { KitTranslate } from './texts';

	let {
		kit,
		ink = $bindable(),
		thickness = $bindable(),
		tool = $bindable(),
		canUndo,
		onundo,
	}: {
		kit: KitTranslate;
		/** The ink and the thickness picked, by their index (`INKS`, `THICKNESSES`). */
		ink: number;
		thickness: number;
		/** The pen, the eraser or the bucket. */
		tool: DrawTool;
		/** Whether there's a stroke to undo. */
		canUndo: boolean;
		onundo: () => void;
	} = $props();

	// The tools a press takes or puts down, in their order on the row.
	const MODES = [
		{ tool: 'eraser', icon: ICONS.eraser, name: 'kit.drawEraser' },
		{ tool: 'fill', icon: ICONS.formatColorFill, name: 'kit.drawFill' },
	] as const;

	// The widest dot, in CSS pixels: the others are as wide against it as their pens.
	const WIDEST_DOT = 22;
	const widest = Math.max(...THICKNESSES.map((each) => each.units));
</script>

<div class="tools">
	<div class="inks" role="group" aria-label={kit('kit.drawInks')}>
		{#each INKS as each, i (each.name)}
			<button
				type="button"
				class="ink"
				aria-label={kit(each.name)}
				aria-pressed={tool !== 'eraser' && ink === i}
				style:--ink={each.color}
				onclick={() => {
					ink = i;
					tool = toolAfterInk(tool);
				}}
			></button>
		{/each}
	</div>
	<div class="row">
		<div class="thicknesses" role="group" aria-label={kit('kit.drawThicknesses')}>
			{#each THICKNESSES as each, i (each.name)}
				<button
					type="button"
					class="tool"
					aria-label={kit(each.name)}
					aria-pressed={tool !== 'fill' && thickness === i}
					onclick={() => {
						thickness = i;
						tool = toolAfterThickness(tool);
					}}
				>
					<span
						class="dot"
						style:--size="{Math.max(4, Math.round((each.units / widest) * WIDEST_DOT))}px"
					></span>
				</button>
			{/each}
		</div>
		{#each MODES as mode (mode.tool)}
			<button
				type="button"
				class="tool"
				aria-label={kit(mode.name)}
				aria-pressed={tool === mode.tool}
				onclick={() => (tool = toolAfterPress(tool, mode.tool))}
			>
				<Icon icon={mode.icon} />
			</button>
		{/each}
		<IconButton
			icon={ICONS.undo}
			label={kit('kit.drawUndo')}
			disabled={!canUndo}
			onclick={onundo}
		/>
	</div>
</div>

<style>
	.tools {
		display: grid;
		gap: var(--ui-space-2);
		width: 100%;
	}

	.inks {
		display: grid;
		grid-template-columns: repeat(10, minmax(0, 1fr));
		gap: var(--ui-space-1);
	}

	.ink {
		aspect-ratio: 1;
		min-width: 24px;
		max-height: var(--ui-size-touch);
		margin: 0;
		padding: 0;
		border: 2px solid rgb(var(--ui-text-rgb) / 20%);
		border-radius: 50%;
		background: var(--ink);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.ink[aria-pressed='true'] {
		border-color: var(--ui-surface);
		box-shadow: 0 0 0 3px var(--ui-text);
	}

	/* Close enough to hold its six buttons in a short phone's column, and wrapping on a narrower one. */
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-1);
	}

	.thicknesses {
		display: flex;
		gap: var(--ui-space-1);
	}

	.tool {
		display: inline-grid;
		place-items: center;
		width: var(--ui-size-touch);
		height: var(--ui-size-touch);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-button-small);
		background: var(--ui-surface);
		color: var(--ui-muted);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.tool[aria-pressed='true'] {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	.dot {
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		background: currentColor;
	}

	.ink:focus,
	.tool:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .ink:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .tool:focus:not(:focus-visible) {
		outline: none;
	}
</style>
