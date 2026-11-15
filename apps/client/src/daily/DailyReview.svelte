<script lang="ts">
	// The day's questions under a finished Daily Trivia's result, as the production client's: "The
	// questions", and each one's mark, a check on the theme's success where the player got it right
	// and a cross on its danger where they didn't, which screen readers hear as "Question 3: wrong";
	// its category, its text and "Answer: …"; and, where it was wrong, "Your answer: …" where the pick
	// is known, or "No answer" where the time ran out. A question answered before a resume says right
	// or wrong alone, as does every one as the screen opens on the result again. One under the other
	// on a phone, and on a computer as many side by side as the width takes.
	import type { I18n } from '@partydita/ui';
	import type { DailyReviewed } from './dailyFinished';
	import { CHECK_ICON, CLOSE_ICON } from './dailyIcons';

	let { i18n, review }: { i18n: Pick<I18n, 't'>; review: readonly DailyReviewed[] } = $props();

	const id = $props.id();
</script>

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
					<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
						<path d={right ? CHECK_ICON : CLOSE_ICON} />
					</svg>
				</span>
				<div class="words">
					{#if catName !== ''}
						<p class="quiet">{catName}</p>
					{/if}
					<p class="text">{text}</p>
					<p class="answer">{i18n.t('daily.answer', { answer })}</p>
					{#if !right && yours !== null}
						<p class="yours">{i18n.t('daily.yours', { answer: yours })}</p>
					{/if}
					{#if unanswered}
						<p class="quiet">{i18n.t('daily.noAnswer')}</p>
					{/if}
				</div>
			</li>
		{/each}
	</ol>
</section>

<style>
	h3 {
		margin: 0;
		font: var(--ui-text-subheading);
	}

	/* As many side by side as the width takes, each at least a column of cards' width: one on a
	   phone, whose column is narrower than two. */
	ol {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--ui-size-aside)), 1fr));
		gap: var(--ui-space-4) var(--ui-space-6);
		margin: var(--ui-space-3) 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		align-items: flex-start;
		gap: var(--ui-space-3);
	}

	/* A disc a chip's size, danger where it was wrong and success where it was right, with the
	   ink's mark. */
	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-chip);
		height: var(--ui-size-chip);
		border-radius: 50%;
		background: var(--ui-danger);
		fill: var(--ui-ink);
	}

	.mark.right {
		background: var(--ui-success);
	}

	svg {
		width: var(--ui-size-icon-small);
		height: var(--ui-size-icon-small);
	}

	.words {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
		font: var(--ui-text-small);
	}

	.quiet {
		color: var(--ui-muted);
	}

	.text {
		font: var(--ui-text-subheading);
	}

	/* The right answer and the player's wrong one, in the theme's success and danger as words. */
	.answer {
		color: var(--ui-success);
		font-weight: 700;
	}

	.yours {
		color: var(--ui-danger-words);
	}
</style>
