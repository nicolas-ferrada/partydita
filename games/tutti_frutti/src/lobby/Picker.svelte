<script lang="ts">
	// The categories the host picks for Tutti Frutti to play, as the production client's lobby offers
	// them: every category of the deck as a chip, in the deck's order, named in the player's
	// language, the picked ones filled with a check; then the host's own, picked, each with an ✕ of its
	// own that takes it out; then a field to add one, and how many are picked. A chip that would take
	// the count out of its range can't be pressed, the ✕ shows only while one can go, and a name the
	// game can't take says why under the field. Each press asks the room, which decides: a chip shows
	// as picked only once it holds it.
	import {
		GameButton,
		Icon,
		ICONS as KIT_ICONS,
		TextField,
		type GameTranslate,
	} from '@partydita/game-kit';
	import {
		TUTTI_FRUTTI_CATEGORY_NAME,
		TUTTI_FRUTTI_DECK,
		TUTTI_FRUTTI_RANGES,
		type TuttiFruttiOptions,
	} from '@partydita/protocol';
	import { ICONS } from '../icons';
	import type { en } from '../texts/en';
	import type { Edit } from './options';
	import {
		canPick,
		canRemove,
		cleanName,
		customProblem,
		pickedOf,
		sayProblem,
		type CustomProblem,
	} from './picker';

	let {
		t,
		options,
		onedit,
	}: {
		t: GameTranslate<typeof en>;
		options: TuttiFruttiOptions;
		onedit: (edit: Edit) => void;
	} = $props();

	let name = $state('');
	let problem = $state<CustomProblem | null>(null);

	const removable = $derived(canRemove(options));
	const said = $derived(problem === null ? undefined : sayProblem(t, problem));

	// As the production client's: what can't be added stays in the field, saying why, until the next
	// try; what can goes, and the field empties for another.
	const add = (): void => {
		const cleaned = cleanName(name);
		problem = customProblem(options, cleaned);
		if (problem !== null) return;
		name = '';
		onedit({ kind: 'add', name: cleaned });
	};
</script>

<div class="picker">
	<div class="chips" role="group" aria-label={t('option.categories')}>
		{#each TUTTI_FRUTTI_DECK as id (id)}
			{@const on = options.chosen.includes(id)}
			<button
				type="button"
				class={{ chip: true, on }}
				aria-pressed={on}
				disabled={!canPick(options, id)}
				onclick={() => onedit({ kind: 'pick', id, on: !on })}
			>
				{#if on}
					<Icon icon={ICONS.check} size={18} />
				{/if}
				<span class="name">{t(`deck.${id}`)}</span>
			</button>
		{/each}
		{#each options.custom as own (own)}
			<span class={{ chip: true, on: true, own: true, off: !removable }}>
				<Icon icon={ICONS.check} size={18} />
				<span class="name">{own}</span>
				{#if removable}
					<button
						type="button"
						class="remove"
						aria-label={t('option.remove', { name: own })}
						onclick={() => onedit({ kind: 'remove', name: own })}
					>
						<span class="x"><Icon icon={KIT_ICONS.close} size={18} /></span>
					</button>
				{/if}
			</span>
		{/each}
	</div>
	<div class="add">
		<TextField
			bind:value={name}
			max={TUTTI_FRUTTI_CATEGORY_NAME.max}
			hint={t('option.customHint')}
			error={said}
			enterkey="done"
			onenter={add}
		/>
		<GameButton text narrow onclick={add}>{t('option.add')}</GameButton>
	</div>
	<p class="count">
		{t('option.picked', {
			count: pickedOf(options),
			min: TUTTI_FRUTTI_RANGES.picked.min,
			max: TUTTI_FRUTTI_RANGES.picked.max,
		})}
	</p>
</div>

<style>
	.picker {
		display: flex;
		flex-direction: column;
		margin-top: 8px;
	}

	/* As the production client's: a wrap of chips, each as wide as its name. */
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}

	/* Material 3's filter chip, as the production client's: outlined, and filled with a check once
	   picked. A name longer than the row takes a second line rather than lose its end. */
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

	.chip.on {
		padding-left: 8px;
		border-color: transparent;
		background: var(--kit-picked);
		color: var(--kit-on-picked);
	}

	/* The host's own, Material 3's input chip, as the production client's: picked, with its check, and
	   at its end the ✕ that takes it out, the only part of it a tap or a click presses. The ✕'s
	   button covers the whole chip, the pointer going through it but on the ✕, so that a d-pad goes
	   to it as to any chip of its row and rings the whole chip: a box at the chip's end alone sits off
	   to the side of the chips above and below. */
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

	.add {
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin-top: 6px;
	}

	/* "Add" in line with the field's box, above what the field says under it. */
	.add > :global(.button) {
		flex: none;
		margin-top: 8px;
	}

	.count {
		margin: 4px 0 0;
		color: rgb(255 255 255 / 70%);
		font-size: 12px;
	}
</style>
