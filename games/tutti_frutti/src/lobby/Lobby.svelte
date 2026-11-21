<script lang="ts">
	// Tutti Frutti's lobby, wherever it's launched from, before a game, laid out as the game's world:
	// its four options that matter most as chips, its pace, the game's language, the rounds and the
	// letters, which whoever may start the game picks (the lobby's `mayStart`), and everyone else
	// reads; and for them, closed until opened, the rest: the gamer categories, where the categories
	// come from, the writing's time, who may call STOP!, the bonus and the timers. Their "Start" stays
	// at the foot, and everyone else reads who starts it. Every choice is an action the room decides
	// on: what shows is the room's lobby, and a refusal says why, with "Try again" for one that got no
	// answer.
	import {
		createLobbyRequests,
		Fold,
		ICONS,
		LobbyLayout,
		LocaleChip,
		OptionChip,
		OptionChips,
		PaceChip,
		Switch,
		type LobbyContext,
	} from '@partydita/game-kit';
	import {
		addBot,
		removeBot,
		selectTuttiFrutti,
		setRoomLocale,
		startGame,
		type ContentLocale,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import Advanced from './Advanced.svelte';
	import { LETTER_CHOICES, LETTER_NAMES, PACE_MINUTES, paceOf, ROUND_CHOICES } from './choices';
	import { edited, holds, TUTTI_FRUTTI, tuttiFruttiOptionsOf, type Edit } from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room } = given;
	const lobby = fromStore(room);
	const options = $derived(tuttiFruttiOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === TUTTI_FRUTTI);
	const pace = $derived(options && paceOf(options));
	const host = $derived(lobby.current.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
	const mayStart = $derived(lobby.current.mayStart);
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const starting = $derived(asked.current.waiting.includes('start'));

	// Built from the room's lobby when its turn comes, with the change before it in. A pace goes
	// again even when the room holds it, as a press on the picked one does; any other change the room
	// already holds goes nowhere, unless one before it is on its way.
	const edit = (change: Edit): void => {
		const build = () => selectTuttiFrutti(edited(tuttiFruttiOptionsOf(room.state), change));
		if (change.kind === 'pace') requests.send('options', build);
		else requests.pick('options', () => holds(tuttiFruttiOptionsOf(room.state), change), build);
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

	// The letters the room holds among those offered, or none for others, which read as "Custom".
	const letters = $derived(options && LETTER_CHOICES.find((choice) => choice === options.letters));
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
				onpick={mayStart ? (next) => edit({ kind: 'pace', pace: next }) : undefined}
			/>
			<LocaleChip {kit} lobby={lobby.current} onpick={hosting ? changeLocale : undefined} />
			{#if options}
				<OptionChip
					icon={ICONS.lightbulb}
					label={t('option.rounds')}
					value={String(options.rounds)}
					choices={ROUND_CHOICES}
					current={options.rounds}
					onpick={mayStart ? (rounds) => edit({ kind: 'set', options: { rounds } }) : undefined}
				/>
				<OptionChip
					icon={ICONS.star}
					label={t('option.letters')}
					value={letters === undefined ? kit('kit.custom') : t(LETTER_NAMES[letters])}
					choices={LETTER_CHOICES}
					current={letters}
					name={(choice) => t(LETTER_NAMES[choice])}
					onpick={mayStart
						? (choice) => edit({ kind: 'set', options: { letters: choice } })
						: undefined}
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
						onpick={(gamer) => edit({ kind: 'set', options: { gamer } })}
					/>
					<Advanced {t} {kit} {options} onedit={edit} />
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
		color: var(--ui-muted);
		text-align: center;
	}
</style>
