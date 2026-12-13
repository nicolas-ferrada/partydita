<script lang="ts">
	// The Zapping's lobby, wherever it's launched from, before a game, laid out as the game's world:
	// its four options that matter most as chips, its pace, the games' language, the rounds, with the
	// count the room holds among them where no pace sets it, as a public room's short match, and the
	// games that can come up, turned on and off by name, every one on where the room holds none, a
	// press that would leave fewer than the API takes dimmed, which whoever may start the game picks
	// (the lobby's `mayStart`), and everyone else reads. For them, closed until opened, the rest:
	// whether the last round counts double. In a public room, which always plays the normal Zapping
	// at its defaults, nobody changes them: whoever leads it reads each chip locked, and a press says
	// why, as its language's does, with nothing more under them. Their "Start" stays at the foot, and
	// everyone else reads who starts it. Every choice is an action the room decides on: what shows is
	// the room's lobby, and a refusal says why, with "Try again" for one that got no answer.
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
		removeBot,
		setRoomLocale,
		startGame,
		type ContentLocale,
		type ShuffleOptions,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import Advanced from './Advanced.svelte';
	import {
		changeShuffle,
		chosenGames,
		FEWEST_GAMES,
		holdsShuffle,
		offeredOf,
		PACE_MINUTES,
		paceOf,
		setPace,
		SHUFFLE,
		shuffleOptionsOf,
		stageChoices,
		withGame,
	} from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room } = given;
	const lobby = fromStore(room);

	// The games of the wheel this app can play a round of, by the names the app gives, which follow
	// the language on screen.
	const rounds = given.games?.rounds ?? [];
	const offered = offeredOf(rounds);
	const chips = offered.flatMap((id) => rounds.filter((game) => game.id === id));

	const options = $derived(shuffleOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === SHUFFLE);
	const mayStart = $derived(lobby.current.mayStart);
	// Whether whoever leads the lobby may change the options too, which the room refuses in a public
	// room; and why not, for the locks they read there.
	const mayChange = $derived(mayStart && lobby.current.public !== true);
	const locked = $derived(mayStart && !mayChange ? t('option.fixed') : undefined);
	const pace = $derived(options && paceOf(options, offered));
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const starting = $derived(asked.current.waiting.includes('start'));

	// The room's lobby when an option's turn comes, with the one before it in: each is sent whole,
	// since an option left out takes its default.
	const change = (option: Partial<ShuffleOptions>): void => {
		requests.pick(
			'options',
			() => holdsShuffle(room.state, option),
			() => changeShuffle(room.state, option),
		);
	};

	// A game on or off, over the games the room holds by its turn.
	const changeGame = (id: string, on: boolean): void => {
		const gamesThen = (): readonly string[] | null =>
			withGame(shuffleOptionsOf(room.state)?.games ?? [], offered, id, on);
		requests.pick(
			'options',
			() => {
				const games = gamesThen();
				return games !== null && holdsShuffle(room.state, { games });
			},
			() => {
				const games = gamesThen();
				return games === null ? null : changeShuffle(room.state, { games });
			},
		);
	};

	// A pace sets every option. It goes again even when the room holds it, as a press on the picked
	// one does.
	const pickPace = (chosen: Pace): void => {
		requests.send('options', () => setPace(room.state, chosen, offered));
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

	/** The games the room holds, in a word: all of them, or how many of all. */
	const gamesSaid = (held: readonly string[]): string => {
		const chosen = chosenGames(held, offered).length;
		return chosen === offered.length
			? t('option.allGames')
			: t('option.someGames', { count: chosen, total: offered.length });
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
		{#snippet games()}
			{#if options}
				{@const chosen = chosenGames(options.games, offered)}
				<p class="hint">{t('option.games', { min: FEWEST_GAMES })}</p>
				{#each chips as game (game.id)}
					{@const on = chosen.includes(game.id)}
					<FilterChip
						label={game.name()}
						{on}
						disabled={withGame(options.games, offered, game.id, !on) === null}
						onpress={() => changeGame(game.id, !on)}
					/>
				{/each}
			{/if}
		{/snippet}
		<OptionChips>
			<PaceChip
				{kit}
				minutes={PACE_MINUTES}
				current={picked ? (pace ?? null) : undefined}
				onpick={mayChange ? pickPace : undefined}
				{locked}
			/>
			<LocaleChip {kit} lobby={lobby.current} onpick={mayStart ? changeLocale : undefined} />
			{#if options}
				<OptionChip
					icon={ICONS.lightbulb}
					label={t('option.stages')}
					value={String(options.stages)}
					choices={stageChoices(options.stages)}
					current={options.stages}
					onpick={mayChange ? (stages) => change({ stages }) : undefined}
					{locked}
				/>
				{#if chips.length >= FEWEST_GAMES}
					<OptionChip
						icon={ICONS.star}
						label={t('option.gamesShort')}
						value={gamesSaid(options.games)}
						panel={mayChange ? games : undefined}
						{locked}
					/>
				{/if}
			{/if}
		</OptionChips>
		{#if mayChange && options}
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

	/* The rest of the options, under the chips. */
	.more {
		margin-top: var(--ui-space-2);
	}

	/* How many games the API takes at least, over them, across the open chip's place. */
	.hint {
		flex-basis: 100%;
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	.reason {
		margin-top: 6px;
		color: var(--kit-muted);
		text-align: center;
	}
</style>
