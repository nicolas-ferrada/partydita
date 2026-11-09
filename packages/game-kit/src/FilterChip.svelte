<script lang="ts">
	// A chip to pick, as the production client's lobbies draw Material 3's filter chip: outlined
	// while off and filled while on, a check before its name once on, or its own icon there on and
	// off, as wide as its name, which takes a second line rather than lose its end. While it can't
	// change, it's dimmed and can't be pressed. One of the player's own, as Material's input chip,
	// shows as on and is taken out by the ✕ at its end, the only part of it a tap or a click
	// presses, there only while it can go.
	import Icon from './Icon.svelte';
	import { ICONS, type IconShape } from './icons';

	let {
		label,
		on,
		icon,
		disabled = false,
		onpress,
		onremove,
		removeLabel,
	}: {
		/** Its name. */
		label: string;
		/** It's picked. */
		on: boolean;
		/** Before its name, on and off, in place of the check. */
		icon?: IconShape;
		/** It can't change now, or one of the player's own can't go. */
		disabled?: boolean;
	} & (
		| {
				/** A press picks it, or drops it. */
				onpress: () => void;
				onremove?: never;
				removeLabel?: never;
		  }
		| {
				onpress?: never;
				/** Its ✕ takes it out. */
				onremove: () => void;
				/** What the ✕ says to a screen reader, as which one it takes out. */
				removeLabel: string;
		  }
	) = $props();
</script>

{#snippet inside()}
	{#if icon !== undefined}
		<span class="lead-icon"><Icon {icon} size={18} /></span>
	{:else if on}
		<Icon icon={ICONS.check} size={18} />
	{/if}
	<span class="name">{label}</span>
{/snippet}

{#if onremove === undefined}
	<button
		type="button"
		class={{ chip: true, on, lead: icon !== undefined }}
		aria-pressed={on}
		{disabled}
		onclick={onpress}
	>
		{@render inside()}
	</button>
{:else}
	<span class={{ chip: true, on, own: true, off: disabled, lead: icon !== undefined }}>
		{@render inside()}
		{#if !disabled}
			<button type="button" class="remove" aria-label={removeLabel} onclick={onremove}>
				<span class="x"><Icon icon={ICONS.close} size={18} /></span>
			</button>
		{/if}
	</span>
{/if}

<style>
	.chip {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		max-width: 100%;
		min-height: 32px;
		margin: 0;
		padding: 5px 12px;
		border: 1px solid var(--kit-outline-variant);
		border-radius: 8px;
		background: transparent;
		color: var(--kit-on-surface-variant);
		font: inherit;
		font-size: 14px;
		font-weight: 500;
		line-height: 20px;
		letter-spacing: 0.1px;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Material's chip leaves less room before a check or an icon than before a name. */
	.chip.on,
	.chip.lead {
		padding-left: 8px;
	}

	.chip.on {
		border-color: transparent;
		background: var(--kit-picked);
		color: var(--kit-on-picked);
	}

	/* An icon of its own is in the theme's pink while off, as Material draws a chip's icon. */
	.lead-icon {
		display: inline-flex;
		flex: none;
		color: var(--kit-pink);
	}

	.chip.on .lead-icon {
		color: inherit;
	}

	/* The ✕'s button covers the whole chip, the pointer going through it but on the ✕, so that a
	   d-pad goes to it as to any chip of its row and rings the whole chip: a box at the chip's end
	   alone sits off to the side of the chips above and below. */
	.chip.own {
		position: relative;
		cursor: default;
	}

	/* Room for the ✕: its 18px, with 8px on either side. */
	.chip.own:not(.off) {
		padding-right: 34px;
	}

	.remove {
		position: absolute;
		inset: -1px;
		display: flex;
		justify-content: flex-end;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: 8px;
		background: transparent;
		color: inherit;
		pointer-events: none;
		-webkit-tap-highlight-color: transparent;
	}

	/* The ✕, as tall as the chip and reaching its end, for a finger. */
	.x {
		display: grid;
		place-items: center;
		padding: 0 9px 0 4px;
		cursor: pointer;
		pointer-events: auto;
		touch-action: manipulation;
	}

	.name {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.chip:disabled,
	.chip.off {
		border-color: rgb(var(--kit-on-surface-rgb) / 12%);
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	.chip.on:disabled,
	.chip.on.off {
		background: rgb(var(--kit-on-surface-rgb) / 12%);
	}

	.chip:disabled .lead-icon,
	.chip.off .lead-icon {
		color: inherit;
	}

	@media (hover: hover) {
		.chip:hover:not(:disabled):not(.off) {
			background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
		}
	}

	.chip:focus,
	.remove:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .remove:focus:not(:focus-visible) {
		outline: none;
	}
</style>
