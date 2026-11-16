<script lang="ts">
	// 21's lobby, wherever it's launched from, before a game, laid out as the game's world: its four
	// options that matter most as chips, its pace, the game's language, the hands and the time to
	// decide, which everyone else reads as the host picks them; and for the host, closed until opened,
	// the rest: whether the last hand counts double. The host's "Start" stays at the foot, and
	// everyone else reads who starts it. Every choice is an action the room decides on: what shows is
	// the room's lobby, and a refusal says why, with "Try again" for one that got no answer.
	import {
		createLobbyRequests,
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
		removeBot,
		setRoomLocale,
		startGame,
		type ContentLocale,
		type TwentyOneOptions,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import Advanced from './Advanced.svelte';
	import {
		changeTwentyOne,
		DECIDE_CHOICES,
		HAND_CHOICES,
		holdsTwentyOne,
		PACE_MINUTES,
		paceOf,
		setPace,
		TWENTY_ONE,
		twentyOneOptionsOf,
	} from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room } = given;
	const lobby = fromStore(room);
	const options = $derived(twentyOneOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === TWENTY_ONE);
	const locale = $derived(lobby.current.contentLocale);
	const host = $derived(lobby.current.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
	const pace = $derived(options && paceOf(options));
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const starting = $derived(asked.current.waiting.includes('start'));

	// The room's lobby when an option's turn comes, with the one before it in: each is sent whole,
	// since an option left out takes its default.
	const change = (option: Partial<TwentyOneOptions>): void => {
		requests.pick(
			'options',
			() => holdsTwentyOne(room.state, option),
			() => changeTwentyOne(room.state, option),
		);
	};

	// A pace sets all three options. It goes again even when the room holds it, as a press on the
	// picked one does.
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
				onpick={hosting ? pickPace : undefined}
			/>
			<LocaleChip {kit} current={locale} onpick={hosting ? changeLocale : undefined} />
			{#if options}
				<OptionChip
					icon={ICONS.lightbulb}
					label={t('option.hands')}
					value={String(options.hands)}
					choices={HAND_CHOICES}
					current={options.hands}
					onpick={hosting ? (hands) => change({ hands }) : undefined}
				/>
				<OptionChip
					icon={ICONS.timer}
					label={t('option.decideSec')}
					value={kit('kit.seconds', { seconds: options.decideSec })}
					choices={DECIDE_CHOICES}
					current={options.decideSec}
					name={(seconds) => kit('kit.seconds', { seconds })}
					onpick={hosting ? (decideSec) => change({ decideSec }) : undefined}
				/>
			{/if}
		</OptionChips>
		{#if hosting && options}
			<div class="more">
				<Fold title={kit('kit.moreSettings')}>
					<Advanced {t} {options} onchange={change} />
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

	/* The rest of the host's options, under the chips. */
	.more {
		margin-top: var(--ui-space-2);
	}

	.reason {
		margin-top: 6px;
		color: var(--kit-muted);
		text-align: center;
	}
</style>
