<script lang="ts">
	// A row of a group (Rows.svelte): an icon, its title with a line under it where it has one, and
	// at its end a value in quieter words, a chevron where it opens something, a switch, or an action.
	// A row that does something is one button, the whole row. One with a switch is named by its
	// title, and a press on its words turns it too; the keyboard and a gamepad reach the switch
	// itself. What can't be undone, as deleting an account, is in danger's words.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons';
	import Switch from './Switch.svelte';

	let {
		title,
		detail,
		icon,
		value,
		opens = false,
		danger = false,
		lang,
		onclick,
		on,
		onchange,
		busy = false,
		end,
		disabled = false,
		haspopup,
		expanded,
		controls,
	}: {
		title: string;
		/** A line under the title, in smaller, quieter words. */
		detail?: string | undefined;
		/** A chrome icon before the title. */
		icon?: IconName | undefined;
		/** What it's set to, at its end, as a setting's choice. */
		value?: string | undefined;
		/** It opens something, as a sheet or a link: a chevron at its end. */
		opens?: boolean;
		/** It does what can't be undone: in danger's words. */
		danger?: boolean;
		/** The title's language, where it isn't the screen's, as a language's own name. */
		lang?: string | undefined;
		/** What a press on the row does: the row is a button. */
		onclick?: () => void;
		/** A switch at its end, and whether it's on now. */
		on?: boolean;
		/** A press on the switch, or on the row's words: what it asks to be. */
		onchange?: (on: boolean) => void;
		/** What the switch's press asked is on its way. */
		busy?: boolean;
		/** An action at its end, as a small button. */
		end?: Snippet;
		/** The row's button, or its switch, can't be pressed now. */
		disabled?: boolean;
		/** For a row that opens a dialog or a menu. */
		haspopup?: 'dialog' | 'menu' | undefined;
		/** For a row that shows and hides something: whether it shows now. */
		expanded?: boolean | undefined;
		/** The id of what it shows and hides. */
		controls?: string | undefined;
	} = $props();

	const id = $props.id();
</script>

{#snippet words()}
	{#if icon}
		<Icon name={icon} />
	{/if}
	<span class="words">
		<span id="{id}-title" class="title" {lang}>{title}</span>
		{#if detail}
			<span id="{id}-detail" class="detail">{detail}</span>
		{/if}
	</span>
{/snippet}

{#snippet tail()}
	{#if value !== undefined}
		<span class="value">{value}</span>
	{/if}
	{#if opens}
		<span class="chevron"><Icon name="chevron" small /></span>
	{/if}
{/snippet}

{#if on !== undefined}
	<div class={{ row: true, danger }}>
		<label class={{ start: true, faded: disabled }} for="{id}-switch">{@render words()}</label>
		<Switch
			id="{id}-switch"
			{on}
			onchange={(next) => onchange?.(next)}
			labelledby="{id}-title"
			describedby={detail ? `${id}-detail` : undefined}
			{disabled}
			{busy}
		/>
	</div>
{:else if end}
	<div class={{ row: true, danger }}>
		<span class="start">{@render words()}</span>
		{@render tail()}
		{@render end()}
	</div>
{:else if onclick}
	<button
		type="button"
		class={{ row: true, pressable: true, danger }}
		aria-haspopup={haspopup}
		aria-expanded={expanded}
		aria-controls={controls}
		{disabled}
		{onclick}
	>
		<span class="start">{@render words()}</span>
		{@render tail()}
	</button>
{:else}
	<div class={{ row: true, danger }}>
		<span class="start">{@render words()}</span>
		{@render tail()}
	</div>
{/if}

<style>
	.row {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
		width: 100%;
		min-height: var(--ui-size-row);
		margin: 0;
		padding: var(--ui-space-2) var(--ui-space-4);
		border: 0;
		background: transparent;
		color: var(--ui-text);
		font: var(--ui-text-option);
		text-align: start;
	}

	/* The group's corners, so that a ring or a mouse's shade on its first or last row follows them. */
	.row:first-child {
		border-top-left-radius: var(--ui-radius-group);
		border-top-right-radius: var(--ui-radius-group);
	}

	.row:last-child {
		border-bottom-left-radius: var(--ui-radius-group);
		border-bottom-right-radius: var(--ui-radius-group);
	}

	.row:not(:last-child) {
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	.start {
		display: flex;
		flex: 1;
		align-items: center;
		align-self: stretch;
		gap: var(--ui-space-3);
		min-width: 0;
		color: inherit;
	}

	label.start {
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
	}

	.start :global(svg) {
		color: var(--ui-muted);
	}

	.words {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.detail {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.value {
		flex: none;
		color: var(--ui-muted);
		font: var(--ui-text-body);
		white-space: nowrap;
	}

	.chevron {
		display: flex;
		flex: none;
		color: var(--ui-muted);
	}

	.danger,
	.danger .start :global(svg) {
		color: var(--ui-danger-words);
	}

	.pressable {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Darker under a mouse, which only raises the contrast of its words. */
	@media (hover: hover) {
		.pressable:hover:not(:disabled) {
			background: rgb(var(--ui-sheet-rgb) / 50%);
		}
	}

	.pressable:disabled,
	.faded {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.pressable:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (Button.svelte says how). */
	:global(html:not([data-gamepad])) .pressable:focus:not(:focus-visible) {
		outline: none;
	}
</style>
