<script lang="ts" generics="Value">
	// A lobby's choice among many, as the production client's drop-down: the value the room holds,
	// underlined with a ▾, which opens the list under it. Each choice is a button, which a finger, the
	// keyboard and a gamepad's d-pad reach alike, and a press asks for it and closes the list; the
	// room decides. The list opens in place rather than over the screen, so that it needs no Back.
	import { tick, type Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';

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
		display: flex;
		align-items: center;
		gap: 4px;
		width: 100%;
		min-height: 48px;
		margin: 0;
		padding: 0;
		border: 0;
		border-bottom: 1px solid #bdbdbd;
		background: transparent;
		color: #fff;
		font: inherit;
		font-size: 16px;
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

	.list {
		max-height: 336px;
		margin: 4px 0 0;
		padding: 8px 0;
		overflow-y: auto;
		border-radius: 4px;
		background: var(--kit-menu);
		box-shadow: 0 2px 6px rgb(0 0 0 / 30%);
		list-style: none;
	}

	.option {
		display: flex;
		align-items: center;
		width: 100%;
		min-height: 48px;
		margin: 0;
		padding: 0 16px;
		border: 0;
		background: transparent;
		color: var(--kit-on-surface);
		font: inherit;
		font-size: 16px;
		text-align: start;
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.option[aria-current='true'] {
		background: rgb(255 255 255 / 8%);
	}

	@media (hover: hover) {
		.option:hover,
		.field:hover {
			background: rgb(255 255 255 / 8%);
		}
	}

	.field:focus,
	.option:focus {
		outline: 3px solid #0b62d6;
		outline-offset: -3px;
	}

	:global(html:not([data-gamepad])) .field:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .option:focus:not(:focus-visible) {
		outline: none;
	}
</style>
