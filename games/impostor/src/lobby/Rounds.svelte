<script lang="ts">
	// The Impostor's rounds in the host's advanced options, as the production client's: the count the
	// room holds, a step at a time, and the automatic rounds as the count they play, with what a table
	// of the fewest players plays under them, as the server's API documents it.
	import { Stepper, type GameTranslate, type KitTranslate } from '@partydita/game-kit';
	import { IMPOSTOR_AUTO, IMPOSTOR_AUTO_ROUNDS } from '@partydita/protocol';
	import type { en } from '../texts/en';
	import { roundChoices, roundsShown } from './choices';

	let {
		t,
		kit,
		rounds,
		onpick,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		/** The rounds the room holds. */
		rounds: number;
		onpick: (rounds: number) => void;
	} = $props();
</script>

<Stepper
	label={t('option.rounds')}
	values={roundChoices(rounds)}
	current={rounds}
	name={roundsShown}
	less={kit('kit.less')}
	more={kit('kit.more')}
	{onpick}
/>
{#if rounds === IMPOSTOR_AUTO}
	<p class="auto">
		{t('option.autoRounds', {
			players: IMPOSTOR_AUTO_ROUNDS.fewPlayers,
			rounds: IMPOSTOR_AUTO_ROUNDS.fewRounds,
		})}
	</p>
{/if}

<style>
	/* As the production client's, under the rounds, with the gap the options under it keep. */
	.auto {
		margin: 0 0 var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}
</style>
