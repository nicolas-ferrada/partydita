<script lang="ts">
	// The categories the host picks for Tutti Frutti to play, as the production client's lobby offers
	// them: every category of the deck as a chip, in the deck's order, named in the player's
	// language, the picked ones filled with a check; then the host's own, picked, each with an ✕ of its
	// own that takes it out; then a field to add one, and how many are picked. A chip that would take
	// the count out of its range can't be pressed, the ✕ shows only while one can go, and a name the
	// game can't take says why under the field. Each press asks the room, which decides: a chip shows
	// as picked only once it holds it.
	import { FilterChip, GameButton, TextField, type GameTranslate } from '@partydita/game-kit';
	import {
		TUTTI_FRUTTI_CATEGORY_NAME,
		TUTTI_FRUTTI_DECK,
		TUTTI_FRUTTI_RANGES,
		type TuttiFruttiOptions,
	} from '@partydita/protocol';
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
			<FilterChip
				label={t(`deck.${id}`)}
				{on}
				disabled={!canPick(options, id)}
				onpress={() => onedit({ kind: 'pick', id, on: !on })}
			/>
		{/each}
		{#each options.custom as own (own)}
			<FilterChip
				label={own}
				on
				disabled={!removable}
				onremove={() => onedit({ kind: 'remove', name: own })}
				removeLabel={t('option.remove', { name: own })}
			/>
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
		<GameButton look="secondary" narrow onclick={add}>{t('option.add')}</GameButton>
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
