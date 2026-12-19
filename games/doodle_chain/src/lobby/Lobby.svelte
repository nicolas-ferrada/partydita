<script lang="ts">
	// Garabato en cadena's lobby, wherever it's launched from, before a game: the words' language and
	// the time every turn takes, which whoever may start the game picks (the lobby's `mayStart`), and
	// everyone else reads; its rules, with the credit for the bots' doodles under them. Their "Start"
	// stays at the foot, as every game's, the room's bots counting toward its seats. Every choice is
	// an action the room decides on: what shows is the room's lobby, and a refusal says why, with
	// "Try again" for one that got no answer.
	import {
		createLobbyRequests,
		ICONS,
		LobbyLayout,
		LocaleChip,
		OptionChip,
		OptionChips,
		type LobbyContext,
	} from '@partydita/game-kit';
	import {
		addBot,
		DOODLE_CHAIN_TIME_SCALES,
		removeBot,
		setRoomLocale,
		startGame,
		type ContentLocale,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import { changeDoodle, DOODLE_CHAIN, doodleOptionsOf } from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room } = given;
	const lobby = fromStore(room);
	const options = $derived(doodleOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === DOODLE_CHAIN);
	const mayStart = $derived(lobby.current.mayStart);
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const starting = $derived(asked.current.waiting.includes('start'));

	const timeName = (scale: number): string => {
		switch (scale) {
			case 1:
				return t('option.time.1');
			case 1.5:
				return t('option.time.1.5');
			default:
				return t('option.time.2');
		}
	};

	const changeTime = (timeScale: number): void => {
		requests.pick(
			'options',
			() => doodleOptionsOf(room.state)?.timeScale === timeScale,
			() => changeDoodle(room.state, { timeScale }),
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
</script>

<LobbyLayout
	context={given}
	lobby={lobby.current}
	busy={asked.current.waiting.length > 0}
	description={t('description')}
	rules={[t('rule1'), t('rule2'), t('rule3')]}
	credit={t('credit')}
	note={asked.current.note}
	onRetry={requests.retry}
	onAddBot={() => requests.send('bots', addBot)}
	onRemoveBot={(bot) => requests.send('bots', () => removeBot(bot))}
	startDisabled={!picked || starting}
	onstart={start}
>
	{#snippet settings()}
		<OptionChips>
			<LocaleChip {kit} lobby={lobby.current} onpick={mayStart ? changeLocale : undefined} />
			{#if options}
				<OptionChip
					icon={ICONS.timer}
					label={t('option.time')}
					value={timeName(options.timeScale)}
					choices={DOODLE_CHAIN_TIME_SCALES}
					current={options.timeScale}
					name={timeName}
					onpick={mayStart ? changeTime : undefined}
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
	.reason {
		margin: var(--ui-space-2) 0 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		text-align: center;
	}
</style>
