<script lang="ts">
	// Dilemma's lobby, wherever it's launched from, before a game, laid out as the game's world, as
	// Hidden Word's: its options as chips, its pace, the dilemmas' language, how many dilemmas and the
	// time to pick, which whoever may start the game picks (the lobby's `mayStart`), and everyone else
	// reads. Their "Start" stays at the foot, and everyone else reads who starts it. Every choice is an
	// action the room decides on: what shows is the room's lobby, and a refusal says why, with "Try
	// again" for one that got no answer.
	import {
		createLobbyRequests,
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
		removeBot,
		setRoomLocale,
		startGame,
		type ContentLocale,
		type DilemmaOptions,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import {
		changeDilemma,
		DILEMMA,
		DILEMMA_CHOICES,
		dilemmaOptionsOf,
		holdsDilemma,
		PACE_MINUTES,
		paceOf,
		PICK_CHOICES,
		setPace,
	} from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room } = given;
	const lobby = fromStore(room);
	const options = $derived(dilemmaOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === DILEMMA);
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
	const change = (option: Partial<DilemmaOptions>): void => {
		requests.pick(
			'options',
			() => holdsDilemma(room.state, option),
			() => changeDilemma(room.state, option),
		);
	};

	// A pace sets both options. It goes again even when the room holds it, as a press on the picked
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

	const secondsName = (seconds: number): string => t('option.seconds', { seconds });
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
				onpick={mayStart ? pickPace : undefined}
			/>
			<LocaleChip {kit} lobby={lobby.current} onpick={hosting ? changeLocale : undefined} />
			{#if options}
				<OptionChip
					icon={ICONS.lightbulb}
					label={t('option.dilemmas')}
					value={String(options.dilemmas)}
					choices={DILEMMA_CHOICES}
					current={options.dilemmas}
					onpick={mayStart ? (dilemmas) => change({ dilemmas }) : undefined}
				/>
				<OptionChip
					icon={ICONS.timer}
					label={t('option.pickSec')}
					value={secondsName(options.pickSec)}
					choices={PICK_CHOICES}
					current={options.pickSec}
					name={secondsName}
					onpick={mayStart ? (pickSec) => change({ pickSec }) : undefined}
				/>
			{/if}
		</OptionChips>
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

	.reason {
		margin-top: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}
</style>
