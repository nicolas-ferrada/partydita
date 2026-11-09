<script lang="ts">
	// One category's field on the player's sheet, as the production client draws it: the category's
	// name as its label, in sky with a person before it for a player's or the host's own, the letter as
	// its hint, a check once the answer counts, and under it the category's hint, or that only the
	// article starts with the letter, or that the answer doesn't. It holds no more than an answer's
	// longest length, the device's keyboard corrects nothing in it, since it changes names and first
	// letters, and its Enter key says "next", or "done" on the sheet's last field.
	import { ICONS as KIT_ICONS, TextField } from '@partydita/game-kit';
	import { TUTTI_FRUTTI_ANSWER_MAX, type TuttiFruttiCategory } from '@partydita/protocol';
	import { markOf } from '../fields';
	import { ICONS } from '../icons';
	import type { Play } from '../play';

	let {
		category,
		text,
		letter,
		articles,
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
		letter: string;
		/** The leading words that don't count for the letter. */
		articles: readonly string[];
		/** The writing is over for the player: dimmed, and out of reach. */
		locked: boolean;
		/** The sheet's last field, whose Enter key says it's done. */
		last: boolean;
		play: Play;
		oninput: (text: string) => void;
		onenter: (event: KeyboardEvent) => void;
		input?: HTMLInputElement | undefined;
	} = $props();

	const mark = $derived(markOf(text, letter, articles));
	const own = $derived(category.id.startsWith('player_') || category.id.startsWith('custom_'));
	const helper = $derived(
		mark.says === 'article' ? play.t('writing.article', { letter }) : category.hint,
	);
</script>

<TextField
	value={text}
	max={TUTTI_FRUTTI_ANSWER_MAX}
	label={category.name}
	hint={play.t('writing.hint', { letter })}
	error={mark.says === 'wrong' ? play.t('writing.wrong', { letter }) : undefined}
	{...helper === undefined ? {} : { helper }}
	{...own ? { lead: ICONS.person } : {}}
	{...mark.filled ? { mark: KIT_ICONS.checkCircle } : {}}
	sky={own}
	disabled={locked}
	autocorrect={false}
	spellcheck={false}
	capitalize="sentences"
	enterkey={last ? 'done' : 'next'}
	{oninput}
	{onenter}
	bind:input
/>
