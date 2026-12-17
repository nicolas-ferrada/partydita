<script lang="ts">
	// The tools beside a drawing pad: the inks in a row, each a swatch of its color named for screen
	// readers; then the pen's thicknesses, each a dot of its width, the eraser, and undo. The ink and
	// the thickness picked show pressed; picking an ink puts the eraser down.
	import { INKS, THICKNESSES } from './draw/drawing';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';
	import type { KitTranslate } from './texts';

	let {
		kit,
		ink,
		thickness,
		eraser,
		canUndo,
		onink,
		onthickness,
		oneraser,
		onundo,
	}: {
		kit: KitTranslate;
		ink: number;
		thickness: number;
		eraser: boolean;
		/** Whether there's a stroke to undo. */
		canUndo: boolean;
		onink: (ink: number) => void;
		onthickness: (thickness: number) => void;
		oneraser: (eraser: boolean) => void;
		onundo: () => void;
	} = $props();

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
				aria-pressed={!eraser && ink === i}
				style:--ink={each.color}
				onclick={() => onink(i)}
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
					aria-pressed={thickness === i}
					onclick={() => onthickness(i)}
				>
					<span
						class="dot"
						style:--size="{Math.max(4, Math.round((each.units / widest) * WIDEST_DOT))}px"
					></span>
				</button>
			{/each}
		</div>
		<button
			type="button"
			class="tool"
			aria-label={kit('kit.drawEraser')}
			aria-pressed={eraser}
			onclick={() => oneraser(!eraser)}
		>
			<Icon icon={ICONS.eraser} />
		</button>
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

	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--ui-space-2);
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
