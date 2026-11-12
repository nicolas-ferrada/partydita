<script lang="ts" generics="Value">
	// A lobby's choice among many, as the production client's drop-down: the value the room holds in a
	// field's box with a ▾, which opens the list under it, in a sheet's fill, the one the room holds
	// ringed as anything picked, with a check. Each choice is a button, which a finger, the
	// keyboard and a gamepad's d-pad reach alike, and a press asks for it and closes the list; the
	// room decides. The list opens in place rather than over the screen, so that it needs no Back.
	import { tick, type Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import Ring from './Ring.svelte';

	let {
		label,
		choices,
		current,
		name,
		onpick,
		item,
	}: {
		/** What it picks, for screen readers: a label that shows sits beside it. */
		label: string;
		choices: readonly Value[];
		/** The one the room holds, or undefined. */
		current: Value | undefined;
		name: (choice: Value) => string;
		onpick: (choice: Value) => void;
		/** A choice drawn in more than its name, as with its icon. */
		item?: Snippet<[choice: Value]>;
	} = $props();

	const id = $props.id();
	let open = $state(false);
	let area: HTMLElement | undefined;

	const hold = (node: HTMLElement): (() => void) => {
		area = node;
		return () => (area = undefined);
	};

	/** Opens or closes the list, the focus on the choice held as it opens, and back on the field. */
	const show = async (to: boolean): Promise<void> => {
		open = to;
		await tick();
		const target = to
			? (area?.querySelector<HTMLElement>('[aria-current="true"]') ??
				area?.querySelector<HTMLElement>('.option'))
			: area?.querySelector<HTMLElement>('.field');
		target?.focus();
	};

	const pick = (choice: Value): void => {
		void show(false);
		if (choice !== current) onpick(choice);
	};
</script>

{#snippet shown(choice: Value)}
	{#if item}
		{@render item(choice)}
	{:else}
		<span class="name">{name(choice)}</span>
	{/if}
{/snippet}

<div class="dropdown" {@attach hold}>
	<button
		type="button"
		class="field"
		aria-label="{label}: {current === undefined ? '' : name(current)}"
		aria-expanded={open}
		aria-controls="{id}-list"
		onclick={() => show(!open)}
	>
		<span class="value">
			{#if current !== undefined}
				{@render shown(current)}
			{/if}
		</span>
		<Icon icon={ICONS.dropDown} />
	</button>
	{#if open}
		<ul id="{id}-list" class="list" aria-label={label}>
			{#each choices as choice, i (i)}
				<li>
					<button
						type="button"
						class="option"
						aria-current={choice === current}
						onclick={() => pick(choice)}
					>
						{@render shown(choice)}
						{#if choice === current}
							<span class="check"><Icon icon={ICONS.check} size={20} /></span>
							<Ring radius="var(--ui-radius-button-small)" />
						{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.dropdown {
		display: flex;
		flex-direction: column;
		width: 100%;
		min-width: 0;
	}

	.field {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-1);
		width: 100%;
		min-height: var(--ui-size-control);
		margin: 0;
		padding: 0 var(--ui-space-2) 0 var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-field);
		background: var(--ui-sunken);
		box-shadow: inset 0 0 0 var(--ui-size-edge) var(--ui-border);
		color: var(--ui-text);
		font: var(--ui-text-field);
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.value {
		display: flex;
		flex: 1;
		align-items: center;
		min-width: 0;
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* Its room around each choice takes a choice's ring, inside what scrolls. */
	.list {
		max-height: 336px;
		margin: var(--ui-space-2) 0 0;
		padding: var(--ui-space-2);
		overflow-y: auto;
		border-radius: var(--ui-radius-card);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
		list-style: none;
	}

	.option {
		position: relative;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		width: 100%;
		min-height: var(--ui-size-touch);
		margin: 0;
		padding: 0 var(--ui-space-3);
		border: 0;
		border-radius: var(--ui-radius-button-small);
		background: transparent;
		color: var(--ui-text);
		font: var(--ui-text-body);
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	li + li {
		margin-top: var(--ui-space-2);
	}

	.check {
		display: inline-flex;
		flex: none;
		margin-left: auto;
	}

	@media (hover: hover) {
		.option:hover,
		.field:hover {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 8%), rgb(var(--ui-text-rgb) / 8%));
		}
	}

	.field:focus,
	.option:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .field:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .option:focus:not(:focus-visible) {
		outline: none;
	}
</style>
