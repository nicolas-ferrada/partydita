<script lang="ts">
	// An option that's on or off, as the production client's switch row: its title and a line under
	// it, with the switch at the end, which a press anywhere on the row asks to turn; the room decides.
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
		gap: 16px;
		min-height: 56px;
		padding: 8px 0;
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
		font-size: 13px;
		font-weight: 600;
	}

	.subtitle {
		font-size: 12px;
		line-height: 1.33;
	}

	.track {
		box-sizing: border-box;
		position: relative;
		flex: none;
		width: 52px;
		height: 32px;
		margin: 0;
		padding: 0;
		border: 2px solid var(--kit-outline);
		border-radius: 16px;
		background: var(--kit-track);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		transition: background 150ms;
	}

	.track:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .track:focus:not(:focus-visible) {
		outline: none;
	}

	.thumb {
		position: absolute;
		top: 50%;
		left: 6px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--kit-outline);
		transform: translateY(-50%);
		transition:
			left 150ms,
			width 150ms,
			height 150ms;
	}

	.on {
		border-color: var(--kit-pink);
		background: var(--kit-pink);
	}

	.on .thumb {
		left: 22px;
		width: 24px;
		height: 24px;
		background: var(--kit-on-pink);
	}

	@media (prefers-reduced-motion: reduce) {
		.track,
		.thumb {
			transition: none;
		}
	}
</style>
