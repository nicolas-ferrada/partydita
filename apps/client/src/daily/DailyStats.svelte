<script lang="ts">
	// The player's Daily Trivia stats, on a card, as the production client's under its result: "Your
	// stats", how many they played, the share of them with every question right, the streak and the
	// best one; then how many plays had each number of right answers, every question first, each a
	// bar as long as its plays against the most any had, today's in the Daily Trivia's own accent,
	// with its words in the theme's rather than quieter, so that it doesn't stand out by its color
	// alone. Every count is the server's, as it came.
	import { DAILY_QUESTIONS, type DailyStats } from '@partydita/protocol';
	import { Card, type I18n } from '@partydita/ui';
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

<Card>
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
				<li class={{ mine }}>
					<span class="of">{i18n.t('daily.rightOf', { hits, total: DAILY_QUESTIONS })}</span>
					<span class="track" aria-hidden="true">
						<span class="bar" style:width="max(4px, {length * 100}%)"></span>
					</span>
					<span class="plays">{plays}</span>
				</li>
			{/each}
		</ul>
	</section>
</Card>

<style>
	.stats {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
	}

	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	/* Four numbers in a row, each over its label. */
	.numbers {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: var(--ui-space-1);
		margin: 0;
	}

	/* Each number at the top, so that they stay in a row where a label takes two lines, as in a
	   computer's column beside the result. */
	.numbers div {
		display: flex;
		flex-direction: column-reverse;
		justify-content: flex-end;
		align-items: center;
		text-align: center;
	}

	dt {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	dd {
		margin: 0;
		font: var(--ui-text-heading);
	}

	.bars {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.bars li {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.of {
		flex: none;
		width: 4em;
	}

	.track {
		flex: 1;
		min-width: 0;
	}

	.bar {
		display: block;
		max-width: 100%;
		height: var(--ui-space-3);
		border-radius: calc(var(--ui-space-3) / 2);
		background: var(--ui-border);
	}

	.plays {
		flex: none;
		min-width: 2em;
		font-weight: 700;
		text-align: end;
	}

	/* Today's, in the Daily Trivia's accent, its words in the theme's own. */
	.bars .mine {
		color: var(--ui-text);
		font-weight: 700;
	}

	.mine .bar {
		background: var(--ui-tip);
	}
</style>
