<script lang="ts">
	// The Zapping's advanced options, as the production client's lobby holds them and nothing else:
	// the rounds, the games that can come up as chips, each by its name, every one on where the room
	// holds none, and whether the last round counts double. The games show only where the app can
	// offer a choice of them. A chip whose press would leave fewer games than the API takes, as the
	// last ones on, is dimmed and can't change. Each shows what the room holds, and a press asks the
	// room for a change.
	import {
		FilterChip,
		Segmented,
		Switch,
		type GameTranslate,
		type RoundGame,
	} from '@partydita/game-kit';
	import type { ShuffleOptions } from '@partydita/protocol';
	import type { en } from '../texts/en';
	import { chosenGames, FEWEST_GAMES, STAGE_CHOICES, withGame } from './options';

	let {
		t,
		options,
		chips,
		onchange,
		ongame,
	}: {
		t: GameTranslate<typeof en>;
		/** As the room holds them. */
		options: ShuffleOptions;
		/** The games of the wheel this app can play a round of, in the wheel's order. */
		chips: readonly RoundGame[];
		/** Asks for these options changed. */
		onchange: (change: Partial<ShuffleOptions>) => void;
		/** Asks for a game on, or off. */
		ongame: (id: string, on: boolean) => void;
	} = $props();

	const offered = $derived(chips.map(({ id }) => id));
	const chosen = $derived(chosenGames(options.games, offered));
</script>

<span class="label" aria-hidden="true">{t('option.stages')}</span>
<Segmented
	label={t('option.stages')}
	choices={STAGE_CHOICES}
	current={options.stages}
	onpick={(stages) => onchange({ stages })}
/>
{#if chips.length >= FEWEST_GAMES}
	<span class="label spaced" aria-hidden="true">{t('option.games', { min: FEWEST_GAMES })}</span>
	<div class="chips" role="group" aria-label={t('option.games', { min: FEWEST_GAMES })}>
		{#each chips as game (game.id)}
			{@const on = chosen.includes(game.id)}
			<FilterChip
				label={game.name()}
				{on}
				disabled={withGame(options.games, offered, game.id, !on) === null}
				onpress={() => ongame(game.id, !on)}
			/>
		{/each}
	</div>
{/if}
<Switch
	title={t('option.doubleLast')}
	on={options.doubleLast}
	onpick={(doubleLast) => onchange({ doubleLast })}
/>

<style>
	/* The production client's form, in the theme's type and spacing: each label over what it names,
	   and a step more between one option and the next. */
	.label {
		font: var(--ui-text-label);
	}

	.spaced {
		margin-top: var(--ui-space-3);
	}

	.label + :global(.segmented),
	.label + .chips {
		margin-top: var(--ui-space-1);
	}

	/* The games wrap as the production client's chips, 6 px apart each way, as a lobby's chips are. */
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
</style>
