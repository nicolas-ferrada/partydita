<script lang="ts">
	// The match's banner, one row over every phase but the podium, as the production client's: the
	// Zapping's mark in yellow, the round, after the round's game while one plays, and ×2 in a round
	// that counts double; then the player's match points, which open everyone's; between rounds, the
	// phase's timer, which never turns urgent, since nobody is waited on; the rules' "?", the host's
	// skip, and the host's "End game". Where the row is too narrow for them all, the controls that
	// don't fit go to a second line, never squeezing the points; in a round, the round's words, its
	// game's name and the round, are cut short before they do. It's the match's header row, which
	// lends the app places at its very start and its very end, on its first line, around all of the
	// rest, which the app moves the page's own controls into, as the way back, where the page is laid
	// out for it.
	import {
		EndGameButton,
		Icon,
		IconButton,
		ICONS,
		lendHeaderEnds,
		ScoreChip,
		Timer,
		type GameTranslate,
		type KitTranslate,
		type PointsFormat,
		type ServerClock,
	} from '@partydita/game-kit';
	import type { Banner } from '../banner';
	import { SHUFFLE_ICONS } from '../icons';
	import type { en } from '../texts/en';

	let {
		t,
		kit,
		clock,
		banner,
		label,
		deadline,
		total,
		points,
		scoresOpen,
		ending = false,
		onscores,
		onrules,
		onskip,
		onend,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		clock: ServerClock;
		/** What it shows. */
		banner: Banner;
		/** The round, as it reads. */
		label: string;
		/** When the phase closes, on the server's clock, or null. */
		deadline: number | null;
		/** The player's match points, or null for one who isn't in the match. */
		total: number | null;
		points: PointsFormat;
		/** Everyone's points show now. */
		scoresOpen: boolean;
		/** "End game" can't be pressed now, as while the room opens again or the end is on its way. */
		ending?: boolean;
		onscores: () => void;
		onrules: () => void;
		/** Asks first. */
		onskip: () => void;
		/** Asks first. */
		onend: () => void;
	} = $props();

	// Its places for the page's own controls, as the match tells them.
	const ends = lendHeaderEnds();
</script>

<div class="row">
	<div class="ends" {@attach ends.start}></div>
	<div class="banner">
		<div class={{ round: true, whole: banner.timer }}>
			<span class="mark"><Icon icon={SHUFFLE_ICONS.shuffle} size={18} /></span>
			<h2 class="label">{label}</h2>
			{#if banner.double}
				<span class="double">{t('double')}</span>
			{/if}
		</div>
		<div class="score">
			<ScoreChip {kit} {total} {points} expanded={scoresOpen} onopen={onscores} />
		</div>
		{#if banner.timer}
			<span class="timer"><Timer {kit} {deadline} {clock} urgentUnder={0} /></span>
		{/if}
		{#if banner.rules}
			<IconButton icon={ICONS.help} label={kit('kit.rules')} haspopup="dialog" onclick={onrules} />
		{/if}
		{#if banner.skip !== null}
			<IconButton icon={SHUFFLE_ICONS.skip} label={t('skip')} haspopup="dialog" onclick={onskip} />
		{/if}
		{#if banner.endGame}
			<EndGameButton {kit} disabled={ending} onclick={onend} />
		{/if}
	</div>
	<div class="ends" {@attach ends.end}></div>
</div>

<style>
	/* The banner, and the places for the page's own controls at either end, out of the way while the
	   app keeps them elsewhere; with them, in the middle of its first line's height, never squeezed:
	   the banner takes the rest. */
	.row {
		display: flex;
		align-items: flex-start;
		gap: var(--ui-space-3);
	}

	.ends {
		display: flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-2);
		min-height: var(--ui-size-round);
	}

	.ends:empty {
		display: none;
	}

	/* One row, as the production client's, whose controls go to a second line, at its end, where the
	   round's words, cut as short as they go, leave them no room. */
	.banner {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: flex-end;
		gap: var(--ui-space-1) var(--ui-space-2);
		min-height: var(--ui-size-round);
	}

	/* The round takes what the controls leave, down to a few words, which an ellipsis cuts: in a round,
	   its game's name and the round. Between rounds, the round alone is never cut, and the controls
	   wrap first. */
	.round {
		display: flex;
		flex: 1 1 0;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 7.5rem;
	}

	.round.whole {
		flex: 1 0 auto;
		min-width: 0;
	}

	.mark {
		display: inline-flex;
		flex: none;
		color: var(--kit-yellow);
	}

	/* In a round, a line over the round's own header, whose title is the heading. */
	.label {
		min-width: 0;
		margin: 0;
		overflow: hidden;
		font: var(--ui-text-subheading);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* Between rounds, the screen's title, as a game's header's. */
	.whole .label {
		overflow: visible;
		font: var(--ui-text-heading);
	}

	/* A chip in the game's yellow, with ink words. */
	.double {
		display: inline-flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		height: var(--ui-size-chip);
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--kit-yellow);
		color: var(--kit-ink);
		font: var(--ui-text-chip);
	}

	/* The points keep their whole width. */
	.score {
		display: flex;
		flex: none;
		max-width: 100%;
		min-width: 0;
	}

	.timer {
		display: inline-flex;
		flex: none;
	}
</style>
