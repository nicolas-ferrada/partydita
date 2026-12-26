<script lang="ts">
	// The clues' foot, fixed under what scrolls, as a chat's field, so that nobody looks for where to
	// write: the player's field on their own turn, or whose turn it is, in one place that keeps the
	// larger of the two through everyone's turns, so that nothing moves as the turn comes to the player
	// and goes on; the first time, a tip over the field, for the turn alone: it stands at
	// the foot, so its room goes with it and the field stays put. The host
	// who plays may skip someone else's turn. On a phone it's a sheet at the screen's foot, edged in
	// the turn's pink while the turn is the player's; on a computer, it's right under the players.
	import { GameButton, hostSeated, takeTip, Tip } from '@partydita/game-kit';
	import {
		impostorSkipTurn,
		impostorSubmitClue,
		type ImpostorPhaseViews,
	} from '@partydita/protocol';
	import type { Snippet } from 'svelte';
	import type { AskNote } from '../asks';
	import Composer from '../parts/Composer.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		sending,
		said,
		note,
	}: {
		view: ImpostorPhaseViews['clues'];
		screen: Screen;
		play: Play;
		/** The player's clue is on its way. */
		sending: boolean;
		/** What the room said of the player's last action. */
		said: AskNote | undefined;
		note: Snippet;
	} = $props();

	const mine = $derived(!screen.watching && view.currentTurn === screen.you);
	// One who gives clues this round, whose field keeps its place through everyone's turns.
	const gives = $derived(!screen.watching && view.order.includes(screen.you));
	// They wrote in the field: the tip goes.
	let wrote = $state(false);
	const refused = $derived(
		said?.kind === 'refused' && said.ask === 'clue' && said.step === screen.step ? said : undefined,
	);
</script>

<div class={{ foot: true, mine }}>
	{#if gives}
		<div class="tip">
			<Tip
				text={play.t('tip.clue')}
				when={mine}
				done={wrote || sending || !mine}
				hold={8_000}
				take={() => takeTip(play.memory, 'clue', play)}
			/>
		</div>
		<!-- The field and whose turn it is in one place, each the other's while it's unseen, so
		     that it keeps the larger as the turn comes to the player and goes on. -->
		<div class="turns">
			{#key `${view.round}:${view.turn}`}
				<Composer
					round={view.round}
					turn={view.turn}
					step={screen.step}
					deadline={screen.deadline}
					live={screen.live}
					{sending}
					{refused}
					{play}
					open={mine}
					onsend={(text) => play.send('clue', impostorSubmitClue(view.round, view.turn, text))}
					onwrite={() => (wrote = true)}
				>
					{#if mine}{@render note()}{/if}
				</Composer>
			{/key}
			<div
				class={{ theirs: true, kept: mine }}
				aria-hidden={mine ? 'true' : undefined}
				inert={mine}
			>
				{@render theirs()}
			</div>
		</div>
	{:else}
		{@render theirs()}
	{/if}
</div>

<!-- Whose turn it is, what the room said, and the host's skip. -->
{#snippet theirs()}
	<p class="turn">{play.t('clues.theirTurn', { name: play.nameOf(view.currentTurn) })}</p>
	{#if !mine}{@render note()}{/if}
	{#if hostSeated(screen)}
		<div class="skip">
			<GameButton
				look="secondary"
				disabled={!screen.live || mine}
				onclick={() => play.send('skip', impostorSkipTurn(view.round, view.turn))}
			>
				{play.t('clues.skip')}
			</GameButton>
		</div>
	{/if}
{/snippet}

<style>
	p {
		margin: 0;
	}

	/* A sheet at a phone's foot, lifted over what scrolls behind its edge. */
	.foot {
		display: flex;
		flex-direction: column;
		padding: var(--ui-space-3) var(--ui-space-4);
		border-top: var(--ui-size-edge) solid transparent;
		border-radius: var(--ui-radius-card) var(--ui-radius-card) 0 0;
		background: var(--ui-sheet);
		box-shadow: var(--ui-lift-sheet);
	}

	/* The player's turn, in the pink that rings it among the players. */
	.mine {
		border-top-color: var(--ui-tip);
	}

	/* On a computer, on the background, as the phase it's right under. */
	:global(html[data-layout='computer']) .foot {
		padding: var(--ui-space-4) var(--ui-space-7) var(--ui-space-6);
		border-top: 0;
		border-radius: 0;
		background: none;
		box-shadow: none;
	}

	/* While the field sits over the phone's keyboard, the tip, which points at where it was, stays
	   out of the way, where the browser can tell. */
	.foot:has(:global(.composer[data-keyboard])) > .tip {
		display: none;
	}

	/* The field and whose turn it is, one over the other, from the place's top. */
	.turns {
		display: grid;
	}

	.turns > :global(*) {
		grid-area: 1 / 1;
		align-self: start;
		min-width: 0;
	}

	.theirs {
		display: flex;
		flex-direction: column;
	}

	/* Unseen, which no screen reader reads either. */
	.kept {
		visibility: hidden;
	}

	.turn {
		font: var(--ui-text-subheading);
		text-align: center;
	}

	.skip {
		margin-top: var(--ui-space-2);
	}

	/* On a phone turned sideways, whose height is short, one row, the clues over it: what the field
	   asks for beside it, or whose turn it is beside the skip, and no tip, which says it again. */
	:global(html[data-sideways]) .foot {
		padding: var(--ui-space-2) var(--ui-space-3);
	}

	:global(html[data-sideways]) .tip {
		display: none;
	}

	:global(html[data-sideways]) .theirs {
		flex-flow: row wrap;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1) var(--ui-space-4);
	}

	:global(html[data-sideways]) .skip {
		margin-top: 0;
	}
</style>
