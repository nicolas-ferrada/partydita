<script lang="ts">
	// Trivia's lobby, wherever it's launched from, before a game, laid out as the game's world: its four
	// options that matter most as chips, its pace, the questions' language, the categories, turned on
	// and off as chips with their icons, every one on where the room holds none and the last one on
	// unable to go, and how many questions, which whoever may start the game picks (the lobby's
	// `mayStart`), and everyone else reads; and for them, closed until opened, the rest: the time to
	// answer, the scoring and the double last question. Their "Start" stays at the foot, and everyone
	// else reads who starts it. Every choice is an action the room decides on: what shows is the
	// room's lobby, and a refusal says why, with "Try again" for one that got no answer.
	import {
		createLobbyRequests,
		FilterChip,
		Fold,
		ICONS,
		LobbyLayout,
		LocaleChip,
		OptionChip,
		OptionChips,
		PaceChip,
		type LobbyContext,
		type Pace,
	} from '@partydita/game-kit';
	import {
		addBot,
		QUIZ_CATEGORIES,
		QUIZ_QUESTION_CHOICES,
		removeBot,
		setRoomLocale,
		startGame,
		type ContentLocale,
		type QuizCategoryId,
		type QuizOptions,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import { categoryIcon } from '../categories';
	import Advanced from './Advanced.svelte';
	import {
		changeQuiz,
		chosenCategories,
		holdsQuiz,
		keepsCategory,
		PACE_MINUTES,
		paceOf,
		QUIZ,
		quizOptionsOf,
		setPace,
		withCategory,
	} from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room } = given;
	const lobby = fromStore(room);
	const options = $derived(quizOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === QUIZ);
	const host = $derived(lobby.current.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
	const mayStart = $derived(lobby.current.mayStart);
	const pace = $derived(options && paceOf(options));
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const starting = $derived(asked.current.waiting.includes('start'));

	// The room's lobby when an option's turn comes, with the one before it in: each is sent whole,
	// since an option left out takes its default.
	const change = (option: Partial<QuizOptions>): void => {
		requests.pick(
			'options',
			() => holdsQuiz(room.state, option),
			() => changeQuiz(room.state, option),
		);
	};

	// A category turned on or off, as the chip showed it, over what the room holds when its turn
	// comes, so that a quick run of presses lands each on the one before it. The last one on stays.
	const pickCategory = (id: QuizCategoryId, on: boolean): void => {
		const categories = () => withCategory(quizOptionsOf(room.state)?.categories ?? [], id, on);
		requests.pick(
			'options',
			() => holdsQuiz(room.state, { categories: categories() }),
			() => changeQuiz(room.state, { categories: categories() }),
		);
	};

	// A pace sets every option. It goes again even when the room holds it, as a press on the picked
	// one does.
	const pickPace = (chosen: Pace): void => {
		requests.send('options', () => setPace(room.state, chosen));
	};

	const changeLocale = (next: ContentLocale): void => {
		requests.pick(
			'locale',
			() => room.state.contentLocale === next,
			() => setRoomLocale(next),
		);
	};

	const start = (): void => {
		if (!starting) requests.send('start', startGame);
	};

	/** The categories the room holds, in a word: all of them, or how many of all. */
	const categoriesSaid = (held: readonly string[]): string => {
		const chosen = chosenCategories(held).length;
		return chosen === QUIZ_CATEGORIES.length
			? t('option.allCategories')
			: t('option.someCategories', { count: chosen, total: QUIZ_CATEGORIES.length });
	};
</script>

<LobbyLayout
	context={given}
	lobby={lobby.current}
	busy={asked.current.waiting.length > 0}
	description={t('description')}
	rules={[t('rule1'), t('rule2'), t('rule3')]}
	{note}
	onRetry={requests.retry}
	onAddBot={() => requests.send('bots', addBot)}
	onRemoveBot={(bot) => requests.send('bots', () => removeBot(bot))}
	startDisabled={!picked || starting}
	onstart={start}
>
	{#snippet settings()}
		{#snippet categories()}
			{#if options}
				{@const chosen = chosenCategories(options.categories)}
				{#each QUIZ_CATEGORIES as id (id)}
					{@const on = chosen.includes(id)}
					<FilterChip
						label={t(`category.${id}`)}
						icon={categoryIcon(id)}
						{on}
						disabled={keepsCategory(options.categories, id)}
						onpress={() => pickCategory(id, !on)}
					/>
				{/each}
			{/if}
		{/snippet}
		<OptionChips>
			<PaceChip
				{kit}
				minutes={PACE_MINUTES}
				current={picked ? (pace ?? null) : undefined}
				onpick={mayStart ? pickPace : undefined}
			/>
			<LocaleChip {kit} lobby={lobby.current} onpick={hosting ? changeLocale : undefined} />
			{#if options}
				<OptionChip
					icon={ICONS.lightbulb}
					label={t('option.categories')}
					value={categoriesSaid(options.categories)}
					panel={mayStart ? categories : undefined}
				/>
				<OptionChip
					icon={ICONS.help}
					label={t('option.questions')}
					value={String(options.questions)}
					choices={QUIZ_QUESTION_CHOICES}
					current={options.questions}
					onpick={mayStart ? (questions) => change({ questions }) : undefined}
				/>
			{/if}
		</OptionChips>
		{#if mayStart && options}
			<div class="more">
				<Fold title={kit('kit.moreSettings')}>
					<Advanced {t} {kit} {options} onchange={change} />
				</Fold>
			</div>
		{/if}
	{/snippet}
	{#snippet reason()}
		{#if !picked}
			<p class="reason">{t('lobby.pickGame')}</p>
		{/if}
	{/snippet}
</LobbyLayout>

<style>
	p {
		margin: 0;
	}

	/* The rest of the options, under the chips. */
	.more {
		margin-top: var(--ui-space-2);
	}

	.reason {
		margin-top: var(--ui-space-2);
		color: var(--kit-muted);
		text-align: center;
	}
</style>
