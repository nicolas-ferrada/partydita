<script lang="ts">
	// A game's end, as the production client's games draw it: confetti, the top three on the podium,
	// rising one after another, or a trophy alone, or neither, the game's headline, as who won, and a
	// line under it where it has one, everyone with their place and points, and a line under each
	// one's name where the game has one, or each one's row as the game draws it, the audience's top,
	// where the room's audience, as the frame over it tells, has anyone in it, so that every game has
	// it, what the game adds under them, and when the room goes back to the lobby, by the phase's
	// deadline. The host may go back now, where they have a seat in the game: the room refuses it from
	// a host who only watches. The game says what each line says, whether the podium or the trophy
	// stands, and how its players and points read.
	// Where the app offers sharing the game's result, as the frame over it tells, "Share" stands under
	// the podium, for everyone who sees it, and shares its best three as the podium names them; or,
	// where the game hands its own result, as the night's table with its award, under the ranking.
	import type { ServerClock } from '@partydita/core';
	import type { Snippet } from 'svelte';
	import AudienceTop from './AudienceTop.svelte';
	import Confetti from './Confetti.svelte';
	import type { GameSeat } from './context';
	import { secondsLeft } from './countdown';
	import { crowdUnder } from './crowd';
	import GameButton from './GameButton.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import Podium from './Podium.svelte';
	import { pointsOf, type PointsFormat } from './points';
	import { hostSeated } from './reading';
	import ScoreRow from './ScoreRow.svelte';
	import { serverNow } from './serverNow.svelte';
	import { sharedPodium, shareUnder, type SharedResult } from './share';
	import type { Standing } from './standings';
	import type { KitTranslate } from './texts';

	let {
		kit,
		clock,
		deadline,
		standings,
		podium,
		trophy = true,
		headline,
		detail = null,
		seatOf,
		nameOf,
		labelOf,
		detailOf,
		points = (count) => pointsOf(kit, count),
		row,
		shared,
		hosting,
		watching,
		disabled,
		onback,
		children,
		note,
	}: {
		kit: KitTranslate;
		clock: ServerClock;
		/** When the room goes back to the lobby, on the server's clock, or null. */
		deadline: number | null;
		/** Everyone ranked, as the server's totals stand. */
		standings: readonly Standing[];
		/** The top three stand on the podium, rather than a trophy alone. */
		podium: boolean;
		/**
		 * Where the podium doesn't stand, a trophy does, unless the game's end has neither, as a table
		 * under its own title.
		 */
		trophy?: boolean;
		/** Who won, or why the game ended, or null for nothing. */
		headline: string | null;
		/** A line under the headline, as how a tie at the top was settled. */
		detail?: string | null;
		seatOf: (id: string) => GameSeat | undefined;
		/** Who `id` is, as the podium names them. */
		nameOf: (id: string) => string;
		/** Who `id` is, as the ranking names them, as with "(you)". */
		labelOf: (id: string) => string;
		/** A line under the name of `id` in the ranking, as how many they got right, or '' for none. */
		detailOf?: (id: string) => string;
		/** How the game words each total, where it does otherwise than game-kit. */
		points?: PointsFormat;
		/**
		 * Each one's row, as the game draws it in place of a row of points, as one that holds more:
		 * given their standing, with their place.
		 */
		row?: Snippet<[standing: Standing]>;
		/**
		 * The game's own result to share, read as "Share" is pressed, where it shares more than its
		 * podium, as the night's table with the award it features: "Share" goes under the ranking then,
		 * podium or not.
		 */
		shared?: () => SharedResult;
		/** The player hosts the room: "Back to the lobby" is theirs, where they have a seat. */
		hosting: boolean;
		/** The player has no seat in the game, as the game reads it: "Back to the lobby" isn't theirs. */
		watching: boolean;
		/** "Back to the lobby" can't be pressed now. */
		disabled: boolean;
		onback: () => void;
		/** What the game adds under the ranking, as what was played. */
		children?: Snippet;
		/** What the game's asks say, at the foot. */
		note?: Snippet;
	} = $props();

	const time = serverNow({ now: () => clock.now() });
	const seconds = $derived(secondsLeft(deadline, time.now));
	const crowd = crowdUnder();
	const audienceTop = $derived(crowd()?.top ?? []);
	const share = shareUnder();
	const sharing = $derived(share());

	// The podium's best three, as it names them, read as "Share" is pressed.
	const podiumResult = (): SharedResult => ({
		podium: sharedPodium(standings, {
			nameOf,
			avatarOf: (id) => seatOf(id)?.avatar ?? null,
			points,
		}),
	});
</script>

{#snippet shareButton(result: () => SharedResult)}
	<div class="share">
		<GameButton look="secondary" narrow icon={ICONS.share} onclick={() => sharing?.(result())}>
			{kit('share.share')}
		</GameButton>
	</div>
{/snippet}

<div class="end">
	<Confetti />
	{#if podium}
		<Podium
			top={standings.slice(0, 3).map(({ id, total, place }) => ({
				id,
				name: nameOf(id),
				points: points(total),
				place,
			}))}
		/>
		{#if sharing && !shared}
			{@render shareButton(podiumResult)}
		{/if}
	{:else if trophy}
		<span class="trophy"><Icon icon={ICONS.trophy} size={56} /></span>
	{/if}
	{#if headline !== null}
		<p class={{ headline: true, top: !podium && !trophy }} role="status">{headline}</p>
	{/if}
	{#if detail !== null}
		<p class="detail">{detail}</p>
	{/if}
	<ol class="rows">
		{#each standings as standing (standing.id)}
			<li>
				{#if row}
					{@render row(standing)}
				{:else}
					<ScoreRow
						place={standing.place}
						seat={seatOf(standing.id)}
						id={standing.id}
						name={labelOf(standing.id)}
						detail={detailOf?.(standing.id) ?? ''}
						points={points(standing.total)}
					/>
				{/if}
			</li>
		{/each}
	</ol>
	{#if sharing && shared}
		{@render shareButton(shared)}
	{/if}
	{#if audienceTop.length > 0}
		<div class="audience"><AudienceTop {kit} top={audienceTop} /></div>
	{/if}
	{@render children?.()}
	{#if seconds !== null}
		<p class="lobby">{kit('kit.lobbyIn', { seconds })}</p>
	{/if}
	{#if hostSeated({ hosting, watching })}
		<div class="back">
			<GameButton {disabled} onclick={onback}>
				{kit('kit.toLobby')}
			</GameButton>
		</div>
	{/if}
	{@render note?.()}
</div>

<style>
	.end {
		position: relative;
		display: flex;
		flex-direction: column;
	}

	p {
		margin: 0;
	}

	.trophy {
		display: flex;
		justify-content: center;
	}

	/* As wide as its words, in the middle, as the production client's. */
	.share {
		display: flex;
		justify-content: center;
		margin-top: 12px;
	}

	.headline {
		margin-top: 8px;
		font-size: 24px;
		font-weight: 900;
		line-height: 1.33;
		text-align: center;
	}

	/* With nothing standing over it, it opens the game's end, as a table's title. */
	.headline.top {
		margin-top: 0;
	}

	/* Quieter words, in the theme's muted, which reads on the sky's foot as white at 70% doesn't. */
	.detail,
	.lobby {
		color: var(--ui-muted);
		text-align: center;
	}

	.rows {
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	.audience {
		margin-top: 8px;
	}

	.lobby {
		margin-top: 12px;
	}

	.back {
		margin-top: 12px;
	}
</style>
