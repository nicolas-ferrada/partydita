<script lang="ts">
	// One category's field on the player's sheet, as the production client draws it: over it, the
	// category's name, with a person before it for a player's or the host's own and its hint after
	// it, quieter; in it, the letter as its hint, and a check once the answer counts; under it, that
	// only the article starts with the letter, that the answer doesn't, or that its word isn't allowed. It holds no more than an
	// answer's longest length, the device's keyboard corrects nothing in it, since it changes names
	// and first letters, and its Enter key says "next", or "done" on the sheet's last field.
	import { Icon, ICONS as KIT_ICONS, TextField } from '@partydita/game-kit';
	import { TUTTI_FRUTTI_ANSWER_MAX, type TuttiFruttiCategory } from '@partydita/protocol';
	import { ownCategory } from '../categories';
	import type { AnswerMark } from '../fields';
	import { ICONS } from '../icons';
	import type { Play } from '../play';

	let {
		category,
		text,
		mark,
		letter,
		locked,
		last,
		play,
		oninput,
		onenter,
		input = $bindable(),
	}: {
		category: TuttiFruttiCategory;
		/** What the player wrote in it. */
		text: string;
		/** What the field shows of it. */
		mark: AnswerMark;
		letter: string;
		/** The writing is over for the player: dimmed, and out of reach. */
		locked: boolean;
		/** The sheet's last field, whose Enter key says it's done. */
		last: boolean;
		play: Play;
		oninput: (text: string) => void;
		onenter: (event: KeyboardEvent) => void;
		input?: HTMLInputElement | undefined;
	} = $props();

	const id = $props.id();
	const own = $derived(ownCategory(category.id));
	const error = $derived.by(() => {
		if (mark.says === 'blocked') return play.t('writing.blocked');
		return mark.says === 'wrong' ? play.t('writing.wrong', { letter }) : undefined;
	});
</script>

<div class={{ answer: true, locked }}>
	<!-- The category names the field, its hint included, as it reads. -->
	<label class="name" for={id}>
		{#if own}
			<span class="own"><Icon icon={ICONS.person} size={16} /></span>
		{/if}
		<span class="label">{category.name}</span>
		{#if category.hint !== undefined}
			<span class="hint"><span aria-hidden="true">·&nbsp;</span>{category.hint}</span>
		{/if}
	</label>
	<TextField
		{id}
		value={text}
		max={TUTTI_FRUTTI_ANSWER_MAX}
		hint={play.t('writing.hint', { letter })}
		{error}
		{...mark.says === 'article' ? { helper: play.t('writing.article', { letter }) } : {}}
		{...mark.filled ? { mark: KIT_ICONS.checkCircle } : {}}
		disabled={locked}
		autocorrect={false}
		spellcheck={false}
		capitalize="sentences"
		enterkey={last ? 'done' : 'next'}
		{oninput}
		{onenter}
		bind:input
	/>
</div>

<style>
	.answer {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
	}

	/* The category's name as a field's label, its hint after it on the same line where it fits. */
	.name {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--ui-space-1);
		font: var(--ui-text-label);
		cursor: text;
	}

	.own {
		display: inline-flex;
		flex: none;
		color: var(--ui-muted);
	}

	.hint {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* Faded with its field, as the one look of what can't be used. */
	.locked .name {
		opacity: var(--ui-disabled);
		cursor: default;
	}
</style>
