<script lang="ts">
	// Trivia's advanced options, as the production client's lobby holds them and nothing else: the
	// questions, the categories as chips with their icons, every one on where the room holds none and
	// the last one on unable to go, the time to answer, the scoring and the double last question. Each
	// shows what the room holds, and a press asks the room for a change.
	import {
		FilterChip,
		Segmented,
		Switch,
		type GameTranslate,
		type KitTranslate,
	} from '@partydita/game-kit';
	import {
		QUIZ_ANSWER_SECONDS,
		QUIZ_CATEGORIES,
		QUIZ_QUESTION_CHOICES,
		type QuizCategoryId,
		type QuizOptions,
	} from '@partydita/protocol';
	import { categoryIcon } from '../categories';
	import type { en } from '../texts/en';
	import { chosenCategories, keepsCategory } from './options';

	let {
		t,
		kit,
		options,
		onchange,
		oncategory,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		/** As the room holds them. */
		options: QuizOptions;
		/** Asks for these options changed. */
		onchange: (change: Partial<QuizOptions>) => void;
		/** Asks for a category on, or off. */
		oncategory: (id: QuizCategoryId, on: boolean) => void;
	} = $props();

	/** The scoring, by whether a right answer scores more the faster it is. */
	const SCORING = [true, false] as const;

	const chosen = $derived(chosenCategories(options.categories));
</script>

<span class="label" aria-hidden="true">{t('option.questions')}</span>
<Segmented
	label={t('option.questions')}
	choices={QUIZ_QUESTION_CHOICES}
	current={options.questions}
	onpick={(questions) => onchange({ questions })}
/>
<span class="label spaced" aria-hidden="true">{t('option.categories')}</span>
<div class="chips" role="group" aria-label={t('option.categories')}>
	{#each QUIZ_CATEGORIES as id (id)}
		{@const on = chosen.includes(id)}
		<FilterChip
			label={t(`category.${id}`)}
			icon={categoryIcon(id)}
			{on}
			disabled={keepsCategory(options.categories, id)}
			onpress={() => oncategory(id, !on)}
		/>
	{/each}
</div>
<span class="label spaced" aria-hidden="true">{t('option.answerSec')}</span>
<Segmented
	label={t('option.answerSec')}
	choices={QUIZ_ANSWER_SECONDS}
	current={options.answerSec}
	name={(seconds) => kit('kit.seconds', { seconds })}
	onpick={(answerSec) => onchange({ answerSec })}
/>
<span class="label spaced" aria-hidden="true">{t('option.scoring')}</span>
<Segmented
	label={t('option.scoring')}
	choices={SCORING}
	current={options.speed}
	name={(speed) => t(speed ? 'option.speed' : 'option.rightOnly')}
	onpick={(speed) => onchange({ speed })}
/>
<Switch
	title={t('option.doubleLast')}
	on={options.doubleLast}
	onpick={(doubleLast) => onchange({ doubleLast })}
/>

<style>
	/* The form as the theme draws one: each label in its label's type, 4 px over what it names, and
	   12 px between one option and the next. */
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

	/* The categories wrap as the production client's chips, 8 px apart each way. */
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-2);
	}
</style>
