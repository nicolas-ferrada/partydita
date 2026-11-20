<script lang="ts">
	// A round button that's only an icon, as the rules' "?", in the theme's round button's look,
	// named in words for screen readers, ringed when the keyboard or a gamepad reaches it. Where it
	// may, its words show beside its icon on a computer, as a small button's, as the lobby's "How to
	// play": the same button, laid out by the page's layout.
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
		words = false,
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
		/** Its words beside its icon where the page is laid out for a computer; a phone's, the icon alone. */
		words?: boolean;
	} = $props();
</script>

<button
	type="button"
	class={['icon-button', { words }]}
	aria-label={label}
	title={label}
	aria-expanded={expanded}
	aria-haspopup={haspopup}
	{disabled}
	{onclick}
>
	<Icon {icon} {size} />
	{#if words}
		<!-- Its name already says them. -->
		<span class="label" aria-hidden="true">{label}</span>
	{/if}
</button>

<style>
	.icon-button {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-muted);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.icon-button:hover:not(:disabled) {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 8%), rgb(var(--ui-text-rgb) / 8%));
		}
	}

	.icon-button:active:not(:disabled) {
		background-image: linear-gradient(rgb(var(--ui-text-rgb) / 12%), rgb(var(--ui-text-rgb) / 12%));
	}

	/* The one look of what can't be used. */
	.icon-button:disabled {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.icon-button:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .icon-button:focus:not(:focus-visible) {
		outline: none;
	}

	.label {
		display: none;
	}

	/* On a computer, its icon and its words, as a small button: as tall, as rounded, as wide as they
	   are, in the theme's words. */
	:global(html[data-layout='computer']) .words {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-2);
		width: auto;
		height: var(--ui-size-control-small);
		padding: 0 var(--ui-space-4) 0 var(--ui-space-3);
		border-radius: var(--ui-radius-button-small);
		color: var(--ui-text);
		font: var(--ui-text-button-small);
		white-space: nowrap;
	}

	:global(html[data-layout='computer']) .words .label {
		display: inline;
	}
</style>
