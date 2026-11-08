<script lang="ts">
	// A button that's only an icon, as the rules' "?", named in words for screen readers, ringed when
	// the keyboard or a gamepad reaches it.
	import Icon from './Icon.svelte';
	import type { IconShape } from './icons';

	let {
		icon,
		label,
		onclick,
		size = 24,
		disabled = false,
		expanded,
		haspopup,
	}: {
		icon: IconShape;
		/** What it does, in words. */
		label: string;
		onclick: (event: MouseEvent) => void;
		/** The icon's size: the button around it is a finger's size whatever it is. */
		size?: number;
		disabled?: boolean;
		expanded?: boolean;
		haspopup?: 'dialog';
	} = $props();
</script>

<button
	type="button"
	class="icon-button"
	aria-label={label}
	title={label}
	aria-expanded={expanded}
	aria-haspopup={haspopup}
	{disabled}
	{onclick}
>
	<Icon {icon} {size} />
</button>

<style>
	.icon-button {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: 40px;
		height: 40px;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: transparent;
		color: var(--kit-on-surface-variant);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.icon-button:hover:not(:disabled) {
			background: rgb(255 255 255 / 8%);
		}
	}

	.icon-button:active:not(:disabled) {
		background: rgb(255 255 255 / 10%);
	}

	.icon-button:disabled {
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	.icon-button:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 1px;
	}

	:global(html:not([data-gamepad])) .icon-button:focus:not(:focus-visible) {
		outline: none;
	}
</style>
