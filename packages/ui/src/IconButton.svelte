<script lang="ts">
	// A round button with a chrome icon and no words, as Close, Back or the gear: a finger's size on
	// every screen, its icon quieter than words until a mouse comes over it, and its name for screen
	// readers alone. Over the plaza, it's lifted, and squarer on a computer, as the chips there.
	import Icon from './Icon.svelte';
	import type { IconName } from './icons';

	let {
		icon,
		label,
		onclick,
		floating = false,
		disabled = false,
		describedby,
		expanded,
		controls,
		haspopup,
	}: {
		icon: IconName;
		/** What it does, which screen readers hear. */
		label: string;
		onclick: () => void;
		/** Over the plaza: lifted, and squarer on a computer. */
		floating?: boolean;
		/** Can't be pressed now: faded, and out of the keyboard's and a gamepad's reach. */
		disabled?: boolean;
		/** The id of a text that says more about what it does. */
		describedby?: string | undefined;
		/** For a button that shows and hides something: whether it shows now. */
		expanded?: boolean | undefined;
		/** The id of what it shows and hides. */
		controls?: string | undefined;
		/** For a button that opens a dialog or a menu. */
		haspopup?: 'dialog' | 'menu' | undefined;
	} = $props();
</script>

<button
	type="button"
	class={{ round: true, floating }}
	aria-label={label}
	aria-describedby={describedby}
	aria-expanded={expanded}
	aria-controls={controls}
	aria-haspopup={haspopup}
	{disabled}
	{onclick}
>
	<Icon name={icon} />
</button>

<style>
	.round {
		box-sizing: border-box;
		display: inline-grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-muted);
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.floating {
		border-radius: var(--ui-radius-float);
		box-shadow: var(--ui-lift-1);
	}

	@media (hover: hover) {
		.round:hover:not(:disabled) {
			color: var(--ui-text);
		}
	}

	.round:active:not(:disabled) {
		transform: scale(0.94);
	}

	.round:disabled {
		box-shadow: none;
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.round:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (Button.svelte says how). */
	:global(html:not([data-gamepad])) .round:focus:not(:focus-visible) {
		outline: none;
	}
</style>
