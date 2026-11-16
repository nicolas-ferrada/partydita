<script lang="ts">
	// Trivia's options past its lobby's chips, as the production client's lobby holds them: the time to
	// answer, the scoring and the double last question. Each shows what the room holds, and a press
	// asks the room for a change.
	import { Segmented, Switch, type GameTranslate, type KitTranslate } from '@partydita/game-kit';
	import { QUIZ_ANSWER_SECONDS, type QuizOptions } from '@partydita/protocol';
	import type { en } from '../texts/en';

	let {
		t,
		kit,
		options,
		onchange,
	}: {
		t: GameTranslate<typeof en>;
		kit: KitTranslate;
		/** As the room holds them. */
		options: QuizOptions;
		/** Asks for these options changed. */
		onchange: (change: Partial<QuizOptions>) => void;
	} = $props();

	/** The scoring, by whether a right answer scores more the faster it is. */
	const SCORING = [true, false] as const;
</script>

<span class="label" aria-hidden="true">{t('option.answerSec')}</span>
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

	.label + :global(.segmented) {
		margin-top: var(--ui-space-1);
	}
</style>
