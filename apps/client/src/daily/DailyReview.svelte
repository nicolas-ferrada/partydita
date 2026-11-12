<script lang="ts">
	// The day's questions under a finished Daily Trivia's result, as the production client's card:
	// "The questions", and each one's mark, mint with a check where the player got it right and pink
	// with a cross where they didn't, which screen readers hear as "Question 3: wrong"; its category,
	// its text and "Answer: …"; and, where it was wrong, "Your answer: …" where the pick is known, or
	// "No answer" where the time ran out. A question answered before a resume says right or wrong
	// alone, as does every one as the screen opens on the result again.
	import Icon from '@partydita/game-kit/Icon';
	import { ICONS } from '@partydita/game-kit/icons';
	import Panel from '@partydita/game-kit/Panel';
	import type { I18n } from '@partydita/ui';
	import type { DailyReviewed } from './dailyFinished';

	let { i18n, review }: { i18n: Pick<I18n, 't'>; review: readonly DailyReviewed[] } = $props();

	const id = $props.id();
</script>

<Panel>
	<section class="review" aria-labelledby="{id}-title">
		<h3 id="{id}-title">{i18n.t('daily.review')}</h3>
		<ol>
			{#each review as { catName, text, answer, right, yours, unanswered }, index (index)}
				<li>
					<span
						class={{ mark: true, right }}
						role="img"
						aria-label={i18n.t(right ? 'daily.right' : 'daily.wrong', { index: index + 1 })}
					>
						<Icon icon={right ? ICONS.checkCircle : ICONS.cancel} />
					</span>
					<div class="words">
						{#if catName !== ''}
							<p class="category">{catName}</p>
						{/if}
						<p class="text">{text}</p>
						<p class="answer">{i18n.t('daily.answer', { answer })}</p>
						{#if !right && yours !== null}
							<p class="yours">{i18n.t('daily.yours', { answer: yours })}</p>
						{/if}
						{#if unanswered}
							<p class="none">{i18n.t('daily.noAnswer')}</p>
						{/if}
					</div>
				</li>
			{/each}
		</ol>
	</section>
</Panel>

<style>
	h3 {
		margin: 0;
		font-size: 17px;
		font-weight: 700;
	}

	ol {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: flex-start;
		gap: 10px;
	}

	/* Pink where it was wrong, the production client's, and mint where it was right. */
	.mark {
		flex: none;
		color: var(--kit-pink);
	}

	.mark.right {
		color: var(--kit-mint);
	}

	.words {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
	}

	.category {
		color: var(--kit-muted);
		font-size: 12px;
	}

	.text {
		font-weight: 700;
	}

	/* The right answer and the player's wrong one, in the theme's success and danger as words, which
	   read on the sheet the screen opens in, as the accents' mint and pink don't. */
	.answer {
		color: var(--ui-success);
	}

	.yours {
		color: var(--ui-danger-words);
	}

	.none {
		color: var(--kit-muted);
	}
</style>
