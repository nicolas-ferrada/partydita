<script lang="ts">
	// A text field: its label over it, the field sunk into the screen inside a thin edge, a hint under
	// it in quieter words, and what's wrong with what's in it under that, in danger's words, which
	// screen readers hear as it shows. An action may sit inside its end, a round button, as the
	// nickname's dice, and a button beside it, as a form's "Save". Whatever else an input takes, as
	// its longest length, its keyboard's Enter or an attachment that puts the focus in it, goes on to
	// it.
	import type { Snippet } from 'svelte';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import IconButton from './IconButton.svelte';
	import type { IconName } from './icons';

	let {
		label,
		value = $bindable(''),
		hint,
		error,
		action,
		beside,
		disabled = false,
		...attributes
	}: Omit<HTMLInputAttributes, 'id' | 'value' | 'class' | 'style' | 'children'> & {
		/** What goes in it, over it. */
		label: string;
		/** What's in it. */
		value?: string;
		/** A line under it, in quieter words, as how long it may be. */
		hint?: string | undefined;
		/** What's wrong with what's in it. */
		error?: string | undefined;
		/** A round button inside its end. */
		action?: { readonly icon: IconName; readonly label: string; readonly onclick: () => void };
		/** A button beside it, as its form's. */
		beside?: Snippet;
		disabled?: boolean;
	} = $props();

	const id = $props.id();
	const describedby = $derived(
		[hint === undefined ? '' : `${id}-hint`, error ? `${id}-error` : ''].filter(Boolean).join(' '),
	);
</script>

<div class="field">
	<label for="{id}-input">{label}</label>
	<div class="line">
		<div class={{ box: true, acted: action !== undefined }}>
			<input
				type="text"
				{...attributes}
				bind:value
				id="{id}-input"
				aria-invalid={error ? true : undefined}
				aria-describedby={describedby || undefined}
				{disabled}
			/>
			{#if action}
				<span class="action">
					<IconButton icon={action.icon} label={action.label} onclick={action.onclick} {disabled} />
				</span>
			{/if}
		</div>
		{#if beside}
			{@render beside()}
		{/if}
	</div>
	{#if hint !== undefined}
		<p id="{id}-hint" class="hint">{hint}</p>
	{/if}
	{#if error}
		<p id="{id}-error" class="error" role="alert">{error}</p>
	{/if}
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		min-width: 0;
		color: var(--ui-text);
	}

	label {
		font: var(--ui-text-label);
	}

	.line {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	.box {
		position: relative;
		flex: 1;
		min-width: 0;
	}

	input {
		box-sizing: border-box;
		width: 100%;
		height: var(--ui-size-control);
		margin: 0;
		padding: 0 var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-field);
		background: var(--ui-sunken);
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-border);
		color: var(--ui-text);
		font: var(--ui-text-field);
	}

	input::placeholder {
		color: var(--ui-muted);
		opacity: 1;
	}

	/* Room for the round button inside its end, which the field grows around where it's shorter. */
	.acted input {
		height: max(var(--ui-size-control), calc(var(--ui-size-round) + 2 * var(--ui-space-1)));
		padding-right: calc(var(--ui-size-round) + 2 * var(--ui-space-1));
	}

	.action {
		position: absolute;
		top: 50%;
		right: var(--ui-space-1);
		display: flex;
		transform: translateY(-50%);
	}

	p {
		margin: 0;
	}

	.hint {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.error {
		color: var(--ui-danger-words);
		font: var(--ui-text-small);
	}

	input:disabled {
		opacity: var(--ui-disabled);
	}

	input:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A tap or a click shows the ring only where the browser shows a field's focus anyway, as it
	   does while it takes typing; a gamepad always does (Button.svelte says how). */
	:global(html:not([data-gamepad])) input:focus:not(:focus-visible) {
		outline: none;
	}
</style>
