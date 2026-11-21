<script lang="ts">
	// The Impostor's lobby, wherever it's launched from, before a game, laid out as the game's world:
	// its four options that matter most as chips, its pace, the words' language, its category and
	// where its words are from, which whoever may start the game picks (the lobby's `mayStart`), and
	// everyone else reads; and for them, closed until opened, the rest: the gamer categories, the
	// rounds, the discussion, the vote and the timers. Their "Start" stays at the foot, and everyone
	// else reads who starts it. Every choice is an action the room decides on: what shows is the
	// room's lobby, and a refusal says why, with "Try again" for one that got no answer.
	import {
		categoryIcon,
		createLobbyRequests,
		Fold,
		Icon,
		ICONS,
		LobbyLayout,
		LocaleChip,
		OptionChip,
		OptionChips,
		PaceChip,
		Segmented,
		Switch,
		type LobbyContext,
		type Pace,
	} from '@partydita/game-kit';
	import {
		addBot,
		removeBot,
		selectImpostor,
		setRoomLocale,
		startGame,
		type ContentLocale,
		type ImpostorOptions,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import {
		CATEGORY_CHOICES,
		categoryName,
		DISCUSSION_CHOICES,
		PACE_MINUTES,
		paceChange,
		paceDefaultsOf,
		paceOf,
		readPaceDefaults,
		regionName,
		regionPlayed,
		regionsOf,
		SCALE_CHOICES,
		SCALE_NAMES,
		VOTE_CHOICES,
		withHeld,
	} from './choices';
	import { changeImpostor, holdsImpostor, IMPOSTOR, impostorOptionsOf } from './options';
	import Rounds from './Rounds.svelte';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	/** The memory's key for what the last pace this device set left the room holding. */
	const PACE_KEY = 'pace';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room, memory } = given;
	const lobby = fromStore(room);
	const options = $derived(impostorOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === IMPOSTOR);
	const locale = $derived(lobby.current.contentLocale);
	const host = $derived(lobby.current.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
	const mayStart = $derived(lobby.current.mayStart);
	const region = $derived(options && regionPlayed(options.region, locale));
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const starting = $derived(asked.current.waiting.includes('start'));

	// What the last pace this device set left the room holding, so that a change of one of the
	// options it sets reads as "Custom". It's taken once the room has answered the pace.
	let defaults = $state(readPaceDefaults(memory.get(PACE_KEY)));
	let pacing = $state<Pace | null>(null);
	$effect(() => {
		if (pacing === null || asked.current.waiting.includes('options') || !options) return;
		if (paceOf(options, undefined) === pacing) {
			defaults = paceDefaultsOf(options);
			memory.set(PACE_KEY, JSON.stringify(defaults));
		}
		pacing = null;
	});
	const pace = $derived(options && paceOf(options, defaults));

	// The room's lobby when an option's turn comes, with the one before it in: each is sent whole,
	// since an option left out takes its default.
	const change = (option: Partial<ImpostorOptions>): void => {
		requests.pick(
			'options',
			() => holdsImpostor(room.state, option),
			() => changeImpostor(room.state, option),
		);
	};

	// A pace sets every option but the region and the gamer categories: the rest take their
	// defaults. It goes again even when the room holds it, as a press on the picked one does.
	const setPace = (chosen: Pace): void => {
		pacing = chosen;
		requests.send('options', () =>
			selectImpostor(paceChange(chosen, impostorOptionsOf(room.state))),
		);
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

	const seconds = (value: number): string => t('option.seconds', { seconds: value });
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
		<OptionChips>
			<PaceChip
				{kit}
				minutes={PACE_MINUTES}
				current={picked ? (pace ?? null) : undefined}
				onpick={mayStart ? setPace : undefined}
			/>
			<LocaleChip {kit} lobby={lobby.current} onpick={hosting ? changeLocale : undefined} />
			{#if options && region !== undefined}
				<OptionChip
					icon={ICONS.lightbulb}
					label={t('option.category')}
					value={t(categoryName(options.category))}
					choices={withHeld(CATEGORY_CHOICES, options.category)}
					current={options.category}
					name={(choice) => t(categoryName(choice))}
					onpick={mayStart ? (category) => change({ category }) : undefined}
				>
					{#snippet item(choice)}
						<span class="category">
							{#if choice !== 'mix'}
								<Icon icon={categoryIcon(choice)} size={18} />
							{/if}
							<span>{t(categoryName(choice))}</span>
						</span>
					{/snippet}
				</OptionChip>
				<OptionChip
					icon={ICONS.groups}
					label={t('lobby.wordsFrom')}
					value={t(regionName(region, locale))}
					choices={withHeld(regionsOf(locale), region)}
					current={region}
					name={(choice) => t(regionName(choice, locale))}
					onpick={mayStart ? (choice) => change({ region: choice }) : undefined}
				/>
			{/if}
		</OptionChips>
		{#if mayStart && options}
			<div class="more">
				<Fold title={kit('kit.moreSettings')}>
					<Switch
						title={t('lobby.gamer')}
						subtitle={t('lobby.gamerHint')}
						on={options.gamer}
						onpick={(on) => change({ gamer: on })}
					/>
					<div class="gap"></div>
					<Rounds {t} {kit} rounds={options.rounds} onpick={(rounds) => change({ rounds })} />
					<span class="label" aria-hidden="true">{t('option.discussion')}</span>
					<Segmented
						label={t('option.discussion')}
						choices={DISCUSSION_CHOICES}
						current={options.discussionSec}
						name={(value) => (value === 0 ? t('option.noDiscussion') : seconds(value))}
						tight
						onpick={(discussionSec) => change({ discussionSec })}
					/>
					<span class="label spaced" aria-hidden="true">{t('option.vote')}</span>
					<Segmented
						label={t('option.vote')}
						choices={VOTE_CHOICES}
						current={options.voteSec}
						name={seconds}
						onpick={(voteSec) => change({ voteSec })}
					/>
					<span class="label spaced" aria-hidden="true">{t('option.timers')}</span>
					<Segmented
						label={t('option.timers')}
						choices={SCALE_CHOICES}
						current={options.timeScale}
						name={(scale) => {
							const key = SCALE_NAMES[scale];
							return key === undefined ? String(scale) : t(key);
						}}
						onpick={(timeScale) => change({ timeScale })}
					/>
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

	.label {
		flex: none;
		font: var(--ui-text-label);
	}

	.spaced {
		margin-top: var(--ui-space-2);
	}

	.label + :global(.segmented) {
		margin-top: var(--ui-space-1);
	}

	.gap {
		height: var(--ui-space-2);
	}

	.category {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.reason {
		margin-top: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}
</style>
