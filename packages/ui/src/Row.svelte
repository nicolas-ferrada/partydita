<script lang="ts">
	// A row of a group (Rows.svelte): an icon, or a mark of its own, its title with a line under it
	// where it has one, and at its end a value in quieter words, a chevron where it opens something,
	// a switch, or an action. A value or an action that doesn't fit beside the words, as on a phone
	// zoomed in, goes under them, never over them. A row that does something is one button, the
	// whole row; one that leads to a page is one link to a new tab; each named by all its words, its
	// value too, as they show.
	// One with a switch is named by its title, and a press on its words turns it too; the keyboard
	// and a gamepad reach the switch itself. One with a switch that also opens something, as a
	// setting with its own step, opens it from its words, which a chevron follows, and turns by its
	// switch alone. What can't be undone, as deleting an account, is in danger's words.
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import type { IconName } from './icons';
	import Switch from './Switch.svelte';

	let {
		title,
		detail,
		icon,
		mark,
		value,
		opens = false,
		danger = false,
		lang,
		id,
		href,
		onclick,
		on,
		onchange,
		busy = false,
		end,
		disabled = false,
		describedby,
		haspopup,
		expanded,
		controls,
	}: {
		title: string;
		/** A line under the title, in smaller, quieter words. */
		detail?: string | undefined;
		/** A chrome icon before the title. */
		icon?: IconName | undefined;
		/** What stands before the title where a chrome icon doesn't, as a game's color. */
		mark?: Snippet | undefined;
		/** What it's set to, at its end, as a setting's choice. */
		value?: string | undefined;
		/** It opens something, as a sheet or a link: a chevron at its end. */
		opens?: boolean;
		/** It does what can't be undone: in danger's words. */
		danger?: boolean;
		/** The title's language, where it isn't the screen's, as a language's own name. */
		lang?: string | undefined;
		/** The id of what a press takes, its button or its link, for whoever gives the focus back to it. */
		id?: string | undefined;
		/** Where it leads, in a new tab: the row is a link. */
		href?: string | undefined;
		/**
		 * What a press on the row does: the row is a button, or with a switch, its words are. On a
		 * link, before it opens, as one that opens through the platform.
		 */
		onclick?: (event: MouseEvent) => void;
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
		/** The id of a text beside it that says more about it, as a line under its group. */
		describedby?: string | undefined;
		/** For a row that opens a dialog or a menu. */
		haspopup?: 'dialog' | 'menu' | undefined;
		/** For a row that shows and hides something: whether it shows now. */
		expanded?: boolean | undefined;
		/** The id of what it shows and hides. */
		controls?: string | undefined;
	} = $props();

	const uid = $props.id();
	// What says more about its switch: its line, and a text beside it. A button or a link is named
	// by all its words, which screen readers hear, and the text beside it says more.
	const switchDescribed = $derived(
		[detail && `${uid}-detail`, describedby].filter(Boolean).join(' ') || undefined,
	);
</script>

{#snippet words(trailing = false)}
	{#if icon || mark}
		<span class="lead">
			{#if icon}
				<Icon name={icon} />
			{:else if mark}
				{@render mark()}
			{/if}
		</span>
	{/if}
	<span class={{ text: true, trailing }}>
		<span class="words">
			<span id="{uid}-title" class="title" {lang}>{title}</span>
			{#if detail}
				<span id="{uid}-detail" class="detail">{detail}</span>
			{/if}
		</span>
		{#if trailing}
			{#if value !== undefined}
				<span class="value">{value}</span>
			{/if}
			{@render end?.()}
		{/if}
	</span>
{/snippet}

{#snippet chevron()}
	<span class="chevron"><Icon name="chevron" small /></span>
{/snippet}

{#if on !== undefined && onclick}
	<div class={{ row: true, danger }}>
		<button
			{id}
			type="button"
			class={{ start: true, opener: true, faded: disabled }}
			aria-describedby={describedby}
			aria-haspopup={haspopup}
			{disabled}
			{onclick}
		>
			{@render words()}
			{#if opens}
				{@render chevron()}
			{/if}
		</button>
		<Switch
			{on}
			onchange={(next) => onchange?.(next)}
			labelledby="{uid}-title"
			describedby={switchDescribed}
			{disabled}
			{busy}
		/>
	</div>
{:else if on !== undefined}
	<div class={{ row: true, danger }}>
		<label class={{ start: true, faded: disabled }} for="{uid}-switch">{@render words()}</label>
		<Switch
			id="{uid}-switch"
			{on}
			onchange={(next) => onchange?.(next)}
			labelledby="{uid}-title"
			describedby={switchDescribed}
			{disabled}
			{busy}
		/>
	</div>
{:else if end}
	<div class={{ row: true, danger }}>
		<span class="start">{@render words(true)}</span>
		{#if opens}
			{@render chevron()}
		{/if}
	</div>
{:else if href !== undefined}
	<a
		{id}
		class={{ row: true, pressable: true, danger }}
		{href}
		target="_blank"
		rel="noopener"
		aria-describedby={describedby}
		{onclick}
	>
		<span class="start">{@render words(true)}</span>
		{#if opens}
			{@render chevron()}
		{/if}
	</a>
{:else if onclick}
	<button
		{id}
		type="button"
		class={{ row: true, pressable: true, danger }}
		aria-describedby={describedby}
		aria-haspopup={haspopup}
		aria-expanded={expanded}
		aria-controls={controls}
		{disabled}
		{onclick}
	>
		<span class="start">{@render words(true)}</span>
		{#if opens}
			{@render chevron()}
		{/if}
	</button>
{:else}
	<div class={{ row: true, danger }}>
		<span class="start">{@render words(true)}</span>
		{#if opens}
			{@render chevron()}
		{/if}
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
		text-decoration: none;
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

	/* The words that open what a row with a switch opens: a finger's height, the row's own padding
	   around them, the chevron right after them. */
	.opener {
		min-height: var(--ui-size-touch);
		margin: 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-button-small);
		background: transparent;
		font: inherit;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* The icon or the mark before the words, in their quieter tone, laid out as if unwrapped: the
	   wrapper keeps that tone off an action at the row's end. */
	.lead {
		display: contents;
	}

	.lead :global(svg) {
		color: var(--ui-muted);
	}

	/* The words, and after them the value or the action at the row's end: beside them where both
	   fit, at the end, and under them where they don't, as on a phone zoomed in, rather than over
	   them, wrapping their own words where even that line is too narrow. */
	.text {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		column-gap: var(--ui-space-3);
		min-width: 0;
	}

	.trailing {
		flex: 1;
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
		min-width: 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	.chevron {
		display: flex;
		flex: none;
		color: var(--ui-muted);
	}

	.danger,
	.danger .lead :global(svg) {
		color: var(--ui-danger-words);
	}

	.pressable {
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* Darker under a mouse, which only raises the contrast of its words; the words that open
	   something beside a switch, lighter. */
	@media (hover: hover) {
		.pressable:hover:not(:disabled) {
			background: rgb(var(--ui-sheet-rgb) / 50%);
		}

		.opener:hover:not(:disabled) :global(svg) {
			color: var(--ui-text);
		}
	}

	.pressable:disabled,
	.faded {
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.pressable:focus,
	.opener:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (Button.svelte says how). */
	:global(html:not([data-gamepad])) .pressable:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .opener:focus:not(:focus-visible) {
		outline: none;
	}
</style>
