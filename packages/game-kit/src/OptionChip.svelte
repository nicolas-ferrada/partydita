<script lang="ts" generics="Value">
	// One option of a game's lobby as a chip, in the world's light glass: its icon, in the primary,
	// its name small over what the room holds. For the host, a press opens its choices in place,
	// across its row of chips under it (OptionChips.svelte), the focus on the one the room holds; a
	// press on one asks for it, closes them and gives the focus back to the chip, and the room
	// decides. Or the chip opens what the game draws in its place, as a few games to turn on and off,
	// which stays open until the chip is pressed again. Where the host can't change it either, as a
	// public room's language, the chip shows a lock, and a press opens why in a few words, in the
	// choices' place, closed as they close; where it offers ways elsewhere instead, as a room in
	// another language, they open under why, the focus on the first, and a press on one closes them
	// and takes it; where it went nowhere, the chip opens again by itself to say why, over the ways,
	// which go again, the focus left where it is. For everyone else, the same chip with nothing to
	// press. The choices open in place rather than over the screen, so that they need no Back.
	import { getContext, tick, type Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	import { ICONS, type IconShape } from './icons';
	import { OPEN_CHIP, type OpenChip } from './optionChips';

	let {
		icon,
		label,
		value,
		choices = [],
		current,
		name,
		lang,
		item,
		onpick,
		panel,
		locked,
		ways = [],
		failure,
	}: {
		icon: IconShape;
		/** The option's name. */
		label: string;
		/** What the room holds, in words. */
		value: string;
		/** What the host picks among. */
		choices?: readonly Value[];
		/** The one the room holds, or undefined for none of them. */
		current?: Value | undefined;
		/** A choice's name, where `item` doesn't draw it. */
		name?: ((choice: Value) => string) | undefined;
		/** The language a choice's name is in, where it isn't the screen's, as a language's own name. */
		lang?: ((choice: Value) => string) | undefined;
		/** A choice drawn in more than its name, as with its icon. */
		item?: Snippet<[choice: Value]> | undefined;
		/** The host's press on a choice. Without it, and without `panel`, the chip is there to read. */
		onpick?: ((choice: Value) => void) | undefined;
		/** What the chip opens in place of a list of choices, as a few things to turn on and off. */
		panel?: Snippet | undefined;
		/** Why the host can't change it either, where they can't: the chip shows a lock, and opens it. */
		locked?: string | undefined;
		/**
		 * Where it's `locked`, the ways elsewhere it offers instead, each a button under why, in its
		 * own words and their language: the chip opens them rather than say it's unavailable. A way
		 * may settle with whether it went nowhere, which opens them again to say why (`failure`).
		 */
		ways?: readonly {
			readonly label: string;
			readonly lang?: string | undefined;
			readonly go: () => void | Promise<boolean>;
		}[];
		/** Where it offers ways elsewhere, why the way last taken went nowhere, where one did. */
		failure?: string | undefined;
	} = $props();

	const id = $props.id();
	// The row's, where the chip is in one: opening it closes the one open before.
	const row = getContext<OpenChip | undefined>(OPEN_CHIP);
	let alone = $state(false);
	const open = $derived(row ? row.open === id : alone);
	const pressable = $derived(onpick !== undefined || panel !== undefined || locked !== undefined);
	// Locked, with ways elsewhere: the chip opens them, and says nothing is unavailable.
	const elsewhere = $derived(locked !== undefined && ways.length > 0);

	let chip = $state<HTMLElement>();
	let area = $state<HTMLElement>();
	let note = $state<HTMLElement>();

	/** Opens or closes the choices, the focus on the one the room holds as they open, and back on the chip. */
	const show = async (to: boolean): Promise<void> => {
		if (row) row.open = to ? id : row.open === id ? null : row.open;
		else alone = to;
		await tick();
		// A locked chip's note takes no focus, so nothing scrolls it into sight as the focus does the
		// choices: it's scrolled there itself, clear of a foot that sticks over what scrolls, as a
		// lobby's Start bar, which pads that foot (`keepFocusClear`). The focus stays on the chip.
		if (to && locked !== undefined && !elsewhere) {
			note?.scrollIntoView({ block: 'nearest' });
			return;
		}
		const target = to
			? (area?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
				area?.querySelector<HTMLElement>('button, [tabindex="0"]'))
			: chip;
		target?.focus();
	};

	// Sent again where the room holds it, so that a pick still on its way never wins over it: an
	// option's own ask skips what the room holds already.
	const pick = (choice: Value): void => {
		void show(false);
		onpick?.(choice);
	};

	const take = async (way: { readonly go: () => void | Promise<boolean> }): Promise<void> => {
		void show(false);
		// Where it went nowhere, the ways open again to say why, where the press was, the focus left on
		// the chip the press gave it back to.
		if ((await way.go()) !== true) return;
		if (row) row.open = id;
		else alone = true;
	};
</script>

{#snippet face()}
	<span class="icon"><Icon {icon} size={20} /></span>
	<span class="words">
		<span class="label">{label}</span>
		<span class="value" lang={current === undefined ? undefined : lang?.(current)}>{value}</span>
	</span>
{/snippet}

<!-- The chip and its choices are the row's own pieces, so that the choices go across it. -->
<div class="option">
	{#if pressable}
		<button
			type="button"
			class={{ chip: true, open }}
			aria-expanded={open}
			aria-controls="{id}-choices"
			aria-disabled={locked === undefined || elsewhere ? undefined : 'true'}
			aria-describedby={locked === undefined
				? undefined
				: elsewhere
					? `${id}-why`
					: `${id}-choices`}
			onclick={() => show(!open)}
			bind:this={chip}
		>
			{@render face()}
			{#if locked !== undefined}
				<span class="lock"><Icon icon={ICONS.lock} size={18} /></span>
			{/if}
		</button>
	{:else}
		<div class="chip still">{@render face()}</div>
	{/if}
	{#if elsewhere}
		<!-- There closed too, unseen, why as the chip's description, as a locked chip's alone is. -->
		<div
			id="{id}-choices"
			class="choices ways"
			role="group"
			aria-label={label}
			hidden={!open}
			bind:this={area}
		>
			<p id="{id}-why" class="why">{locked}</p>
			<!-- Only while open, so that it's said as it shows. -->
			{#if failure !== undefined && open}
				<p class="why failure" role="alert">{failure}</p>
			{/if}
			{#each ways as way, i (i)}
				<button type="button" class="choice" lang={way.lang} onclick={() => void take(way)}>
					{way.label}
				</button>
			{/each}
		</div>
	{:else if locked !== undefined}
		<!-- There closed too, unseen, as the chip's description: a screen reader says why as it reaches
		     the chip, before any press. -->
		<p id="{id}-choices" class="choices why" hidden={!open} bind:this={note}>{locked}</p>
	{:else if open}
		<div id="{id}-choices" class="choices" role="group" aria-label={label} bind:this={area}>
			{#if panel}
				{@render panel()}
			{:else}
				{#each choices as choice, i (i)}
					<button
						type="button"
						class={{ choice: true, picked: choice === current }}
						aria-pressed={choice === current}
						lang={lang?.(choice)}
						onclick={() => pick(choice)}
					>
						{#if item}
							{@render item(choice)}
						{:else}
							{name?.(choice) ?? String(choice)}
						{/if}
						{#if choice === current}
							<Icon icon={ICONS.check} size={18} />
						{/if}
					</button>
				{/each}
			{/if}
		</div>
	{/if}
</div>

<style>
	.option {
		display: contents;
	}

	/* As tall as an option's chip, at least, and taller only where its words wrap, as zoomed in. */
	.chip {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
		min-height: var(--ui-size-option-chip);
		margin: 0;
		padding: var(--ui-space-1) var(--ui-space-3);
		border: 0;
		border-radius: var(--ui-radius-button-small);
		background: var(--ui-glass);
		box-shadow: inset 0 0 0 var(--ui-size-divider) var(--ui-glass-edge);
		color: var(--ui-text);
		text-align: start;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	button.chip {
		cursor: pointer;
	}

	/* Open, in the words' own color, its words in ink, as the boards draw it. */
	.chip.open {
		background: var(--ui-text);
		box-shadow: none;
		color: var(--ui-ink);
	}

	.icon {
		display: inline-flex;
		flex: none;
		color: var(--ui-primary);
	}

	.open .icon {
		color: var(--ui-ink);
	}

	/* At the chip's end, where a list's chevron would be, in the name's muted color. */
	.lock {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}

	.open .lock {
		color: var(--ui-ink);
	}

	.words {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
	}

	/* Each on one line, cut short where it doesn't fit, so that every chip keeps its height: a long
	   value reads whole among the chip's choices. */
	.label,
	.value {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.label {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.open .label {
		color: var(--ui-ink);
	}

	.value {
		font: var(--ui-text-label);
	}

	/* Across the row, under the chip that opened them, on a sheet's fill: each choice a pill, the one
	   the room holds filled in the primary with ink words and its check. */
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
		grid-column: 1 / -1;
		padding: var(--ui-space-3);
		border-radius: var(--ui-radius-card);
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-2);
	}

	.why {
		margin: 0;
		color: var(--ui-text);
		font: var(--ui-text-body);
	}

	.why[hidden],
	.ways[hidden] {
		display: none;
	}

	/* Why on a line of its own, why the last way went nowhere under it, in its smaller words, and the
	   ways under them, each a pill. */
	.ways .why {
		flex-basis: 100%;
	}

	.ways .failure {
		font: var(--ui-text-small);
	}

	.choice {
		box-sizing: border-box;
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		min-height: var(--ui-size-control-small);
		margin: 0;
		padding: 0 var(--ui-space-3);
		border: 0;
		border-radius: var(--ui-radius-button-small);
		background: var(--ui-raised);
		color: var(--ui-text);
		font: var(--ui-text-label);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.choice.picked {
		background: var(--ui-primary);
		color: var(--ui-ink);
	}

	@media (hover: hover) {
		button.chip:not(.open):hover {
			background-image: linear-gradient(var(--ui-glass), var(--ui-glass));
		}

		.choice:hover {
			background-image: linear-gradient(rgb(var(--ui-text-rgb) / 8%), rgb(var(--ui-text-rgb) / 8%));
		}
	}

	.chip:focus,
	.choice:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .choice:focus:not(:focus-visible) {
		outline: none;
	}
</style>
