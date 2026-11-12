<script lang="ts">
	// A chip to pick, as the production client's lobbies use Material 3's filter chip, in the design
	// system's chip: raised while off and filled in the theme's primary with ink words while on, as a
	// picked segment, a check before its name once on, or its own icon there on and off, as wide as
	// its name, which takes a second line rather than lose its end. While it can't change, it's faded
	// as anything that can't be used and can't be pressed. One of the player's own, as Material's input chip,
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

	/**
	 * Whether a click on an own chip's ✕ button takes it out: on the ✕ itself, or with no pointer, as
	 * the keyboard's Enter and a controller's A press it.
	 */
	const onMark = (event: MouseEvent): boolean =>
		event.detail === 0 || (event.target instanceof Element && event.target.closest('.x') !== null);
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
			<button
				type="button"
				class="remove"
				aria-label={removeLabel}
				onclick={(event) => {
					if (onMark(event)) onremove();
				}}
			>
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
		gap: var(--ui-space-1);
		min-width: 0;
		max-width: 100%;
		min-height: var(--ui-size-chip);
		margin: 0;
		padding: var(--ui-space-1) var(--ui-space-3);
		border: 0;
		border-radius: var(--ui-radius-chip);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-chip);
		line-height: 1.3;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Less room before a check or an icon than before a name. */
	.chip.on,
	.chip.lead {
		padding-left: var(--ui-space-2);
	}

	.chip.on {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	/* An icon of its own is muted while off. */
	.lead-icon {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}

	.chip.on .lead-icon {
		color: inherit;
	}

	/* The ✕'s button covers the whole chip, so that a d-pad goes to it as to any chip of its row and
	   rings the whole chip: a box at the chip's end alone sits off to the side of the chips above and
	   below. It takes the pointer, so that what's at its middle is itself, but a tap or a click acts
	   only on the ✕ (onMark). */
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
		inset: 0;
		display: flex;
		justify-content: flex-end;
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-chip);
		background: transparent;
		color: inherit;
		cursor: default;
		-webkit-tap-highlight-color: transparent;
	}

	/* The ✕, as tall as the chip and reaching its end, for a finger. */
	.x {
		display: grid;
		place-items: center;
		padding: 0 9px 0 4px;
		cursor: pointer;
		touch-action: manipulation;
	}

	.name {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	/* The one look of what can't be used. */
	.chip:disabled,
	.chip.off {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	@media (hover: hover) {
		.chip:hover:not(:disabled):not(.off) {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 8%), rgb(var(--ui-text-rgb) / 8%));
		}

		.chip.on:hover:not(:disabled):not(.off) {
			background-image: linear-gradient(rgb(var(--ui-ink-rgb) / 8%), rgb(var(--ui-ink-rgb) / 8%));
		}
	}

	.chip:focus,
	.remove:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .remove:focus:not(:focus-visible) {
		outline: none;
	}
</style>
