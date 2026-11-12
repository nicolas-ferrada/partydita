<script lang="ts">
	// An option that's on or off, as the production client's switch row: its title and a line under
	// it, with the design system's switch at the end, a raised track edged in the theme's border with
	// a muted knob, and the primary's track with a sheet's knob while on, which a press anywhere on the row asks to turn; the room decides.
	// The keyboard and a gamepad reach the switch itself, at the row's end, so that a d-pad going up
	// or down a lobby lands on what's under it rather than skip it for a row as wide as the screen.
	let {
		title,
		subtitle,
		on,
		onpick,
	}: {
		title: string;
		subtitle?: string;
		/** As the room holds it. */
		on: boolean;
		/** Asks for it turned. */
		onpick: (on: boolean) => void;
	} = $props();

	const id = $props.id();
</script>

<div class="row">
	<label class="words" for={id}>
		<span id="{id}-title" class="title">{title}</span>
		{#if subtitle}
			<span id="{id}-subtitle" class="subtitle">{subtitle}</span>
		{/if}
	</label>
	<button
		{id}
		type="button"
		class={{ track: true, on }}
		role="switch"
		aria-checked={on}
		aria-labelledby="{id}-title"
		aria-describedby={subtitle ? `${id}-subtitle` : undefined}
		onclick={() => onpick(!on)}
	>
		<span class="thumb"></span>
	</button>
</div>

<style>
	.row {
		display: flex;
		align-items: center;
		gap: var(--ui-space-4);
		min-height: var(--ui-size-row);
		padding: var(--ui-space-1) 0;
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.title {
		font: var(--ui-text-label);
	}

	.subtitle {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.track {
		--knob: calc(var(--ui-size-switch-height) - 2 * var(--ui-space-1));
		box-sizing: border-box;
		position: relative;
		flex: none;
		width: var(--ui-size-switch-width);
		height: var(--ui-size-switch-height);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-size-switch-height);
		background: var(--ui-raised);
		box-shadow: inset 0 0 0 var(--ui-size-edge-thin) var(--ui-border);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		transition: background 150ms;
	}

	.track:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .track:focus:not(:focus-visible) {
		outline: none;
	}

	.thumb {
		position: absolute;
		top: var(--ui-space-1);
		left: var(--ui-space-1);
		width: var(--knob);
		height: var(--knob);
		border-radius: 50%;
		background: var(--ui-muted);
		transition:
			left 150ms,
			background 150ms;
	}

	.on {
		background: var(--ui-primary);
		box-shadow: none;
	}

	.on .thumb {
		left: calc(100% - var(--knob) - var(--ui-space-1));
		background: var(--ui-sheet);
	}

	@media (prefers-reduced-motion: reduce) {
		.track,
		.thumb {
			transition: none;
		}
	}
</style>
