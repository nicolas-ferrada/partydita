<script lang="ts">
	// A game's end, as the production client's games draw it: confetti, the top three on the podium,
	// rising one after another, or a trophy alone, the game's headline, as who won, and a line under
	// it where it has one, everyone with their place and points, and a line under each one's name
	// where the game has one, what the game adds under them, and when the room goes back to the
	// lobby, by the phase's deadline. The host may go back now. The game says what each line says,
	// whether the podium stands, and how its players and points read.
	import type { ServerClock } from '@partydita/core';
	import type { Snippet } from 'svelte';
	import Confetti from './Confetti.svelte';
	import type { GameSeat } from './context';
	import { secondsLeft } from './countdown';
	import GameButton from './GameButton.svelte';
	import Icon from './Icon.svelte';
	import { ICONS } from './icons';
	import Podium from './Podium.svelte';
	import { pointsOf, type PointsFormat } from './points';
	import ScoreRow from './ScoreRow.svelte';
	import { serverNow } from './serverNow.svelte';
	import type { Standing } from './standings';
	import type { KitTranslate } from './texts';

	let {
		kit,
		clock,
		deadline,
		standings,
		podium,
		headline,
		detail = null,
		seatOf,
		nameOf,
		labelOf,
		detailOf,
		points = (count) => pointsOf(kit, count),
		hosting,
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
		/** "Back to the lobby" shows, as only the host's screen has it. */
		hosting: boolean;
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
</script>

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
	{:else}
		<span class="trophy"><Icon icon={ICONS.trophy} size={56} /></span>
	{/if}
	{#if headline !== null}
		<p class="headline" role="status">{headline}</p>
	{/if}
	{#if detail !== null}
		<p class="detail">{detail}</p>
	{/if}
	<ol class="rows">
		{#each standings as { id, total, place } (id)}
			<li>
				<ScoreRow
					{place}
					seat={seatOf(id)}
					name={labelOf(id)}
					detail={detailOf?.(id) ?? ''}
					points={points(total)}
				/>
			</li>
		{/each}
	</ol>
	{@render children?.()}
	{#if seconds !== null}
		<p class="lobby">{kit('kit.lobbyIn', { seconds })}</p>
	{/if}
	{#if hosting}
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

	.headline {
		margin-top: 8px;
		font-size: 24px;
		font-weight: 900;
		line-height: 1.33;
		text-align: center;
	}

	.detail,
	.lobby {
		color: rgb(255 255 255 / 70%);
		text-align: center;
	}

	.rows {
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	.lobby {
		margin-top: 12px;
	}

	.back {
		margin-top: 12px;
	}
</style>
