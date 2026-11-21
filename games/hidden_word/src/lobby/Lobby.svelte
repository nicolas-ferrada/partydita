<script lang="ts">
	// Hidden Word's lobby, wherever it's launched from, before a game, laid out as the game's world:
	// its options as chips, its pace, the words' language, how many words and the time per turn, which
	// whoever may start the game picks (the lobby's `mayStart`), and everyone else reads. Their
	// "Start" stays at the foot, and everyone else reads who starts it. Every choice is an action the
	// room decides on: what shows is the room's lobby, and a refusal says why, with "Try again" for
	// one that got no answer.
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
		HIDDEN_WORD_AUTO,
		HIDDEN_WORD_TURN_SECONDS,
		removeBot,
		setRoomLocale,
		startGame,
		type ContentLocale,
		type HiddenWordOptions,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import {
		changeHiddenWord,
		HIDDEN_WORD,
		hiddenWordOptionsOf,
		holdsHiddenWord,
		PACE_MINUTES,
		paceOf,
		setPace,
		WORD_CHOICES,
	} from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room } = given;
	const lobby = fromStore(room);
	const options = $derived(hiddenWordOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === HIDDEN_WORD);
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
	const change = (option: Partial<HiddenWordOptions>): void => {
		requests.pick(
			'options',
			() => holdsHiddenWord(room.state, option),
			() => changeHiddenWord(room.state, option),
		);
	};

	// A pace sets every option the lobby offers. It goes again even when the room holds it, as a
	// press on the picked one does.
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

	const turnName = (seconds: number): string =>
		seconds === HIDDEN_WORD_AUTO ? t('option.auto') : t('option.seconds', { seconds });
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
					label={t('option.words')}
					value={String(options.words)}
					choices={WORD_CHOICES}
					current={options.words}
					onpick={mayStart ? (words) => change({ words }) : undefined}
				/>
				<OptionChip
					icon={ICONS.timer}
					label={t('option.turnSec')}
					value={turnName(options.turnSec)}
					choices={HIDDEN_WORD_TURN_SECONDS}
					current={options.turnSec}
					name={turnName}
					onpick={mayStart ? (turnSec) => change({ turnSec }) : undefined}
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
		color: var(--kit-muted);
		text-align: center;
	}
</style>
