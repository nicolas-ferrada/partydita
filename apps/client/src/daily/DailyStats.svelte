<script lang="ts">
	// The player's Daily Trivia stats, as the production client's card under its result: "Your
	// stats", how many they played, the share of them with every question right, the streak and the
	// best one; then how many plays had each number of right answers, every question first, each a
	// bar as long as its plays against the most any had, today's in mint. Every count is the server's,
	// as it came.
	import Panel from '@partydita/game-kit/Panel';
	import { DAILY_QUESTIONS, type DailyStats } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import { barsOf, perfectPercent } from './dailyStats';

	let {
		i18n,
		stats,
		streak,
		today = null,
	}: {
		i18n: Pick<I18n, 't'>;
		stats: DailyStats;
		/** The streak today's play makes. */
		streak: number;
		/** How many right answers today's play had, once finished: its bar is marked. */
		today?: number | null;
	} = $props();

	const id = $props.id();
	const numbers = $derived([
		{ value: String(stats.played), label: i18n.t('daily.statsPlayed') },
		{
			value: i18n.t('daily.percent', { percent: perfectPercent(stats) }),
			label: i18n.t('daily.statsPerfect', { total: DAILY_QUESTIONS }),
		},
		{ value: String(streak), label: i18n.t('daily.statsStreak') },
		{ value: String(stats.bestStreak), label: i18n.t('daily.statsBest') },
	]);
	const bars = $derived(barsOf(stats, today));
</script>

<Panel>
	<section class="stats" aria-labelledby="{id}-title">
		<h3 id="{id}-title">{i18n.t('daily.stats')}</h3>
		<dl class="numbers">
			{#each numbers as { value, label } (label)}
				<div>
					<dt>{label}</dt>
					<dd>{value}</dd>
				</div>
			{/each}
		</dl>
		<ul class="bars">
			{#each bars as { hits, plays, length, today: mine } (hits)}
				<li>
					<span class="of">{i18n.t('daily.rightOf', { hits, total: DAILY_QUESTIONS })}</span>
					<span class="track" aria-hidden="true">
						<span class={{ bar: true, mine }} style:width="max(4px, {length * 100}%)"></span>
					</span>
					<span class="plays">{plays}</span>
				</li>
			{/each}
		</ul>
	</section>
</Panel>

<style>
	.stats {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	h3 {
		margin: 0;
		font-size: 17px;
		font-weight: 700;
	}

	/* Four numbers in a row, each over its label. */
	.numbers {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 4px;
		margin: 0 0 2px;
	}

	.numbers div {
		display: flex;
		flex-direction: column-reverse;
		align-items: center;
		text-align: center;
	}

	dt {
		color: var(--kit-muted);
		font-size: 12px;
		line-height: 1.3;
	}

	dd {
		margin: 0;
		font-size: 22px;
		font-weight: 900;
	}

	.bars {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.bars li {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 13px;
	}

	.of {
		flex: none;
		width: 56px;
		color: var(--kit-muted);
	}

	.track {
		flex: 1;
		min-width: 0;
	}

	.bar {
		display: block;
		max-width: 100%;
		height: 16px;
		border-radius: 8px;
		background: rgb(255 255 255 / 22%);
	}

	/* Today's, in the production client's mint. */
	.mine {
		background: var(--kit-mint);
	}

	.plays {
		flex: none;
		min-width: 32px;
		text-align: end;
	}
</style>
