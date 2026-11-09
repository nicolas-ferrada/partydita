<script lang="ts">
	// The categories the host picks for Tutti Frutti to play, as the production client's lobby offers
	// them: every category of the deck as a chip, in the deck's order, named in the player's
	// language, the picked ones filled with a check; then the host's own, each with an ✕, a press taking
	// it out; then a field to add one, and how many are picked. A chip that would take the count out of
	// its range can't be pressed, and a name the game can't take says why under the field. Each press
	// asks the room, which decides: a chip shows as picked only once it holds it.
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
			<button
				type="button"
				class="chip on own"
				aria-label={t('option.remove', { name: own })}
				disabled={!removable}
				onclick={() => onedit({ kind: 'remove', name: own })}
			>
				<span class="name">{own}</span>
				{#if removable}
					<Icon icon={KIT_ICONS.close} size={18} />
				{/if}
			</button>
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

	/* In columns of the same width, rather than the production client's wrap of chips each as wide as
	   its name: a d-pad going down a wrap of uneven rows skips a row whose chips sit off to the side of
	   those above and below, so a controller couldn't reach them. In columns, the chip under each one
	   is straight below it. */
	.chips {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 6px;
	}

	/* Material 3's filter chip, as the production client's: outlined, and filled with a check once
	   picked. A long name takes a second line rather than lose its end. */
	.chip {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
		width: 100%;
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

	/* The host's own: its name, and the ✕ that takes it out at its end. */
	.chip.own {
		justify-content: space-between;
		padding: 5px 8px 5px 12px;
	}

	.name {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.chip:disabled {
		border-color: rgb(var(--kit-on-surface-rgb) / 12%);
		color: rgb(var(--kit-on-surface-rgb) / 38%);
		cursor: default;
	}

	.chip.on:disabled {
		background: rgb(var(--kit-on-surface-rgb) / 12%);
	}

	@media (hover: hover) {
		.chip:hover:not(:disabled) {
			background-image: linear-gradient(rgb(255 255 255 / 8%), rgb(255 255 255 / 8%));
		}
	}

	.chip:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible) {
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
