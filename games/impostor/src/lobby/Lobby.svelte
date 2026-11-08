<script lang="ts">
	// The Impostor's lobby, wherever it's launched from, before a game. The host picks how long it
	// plays from a preset, opens the options to pick each one and the language of its words, adds and
	// removes bots, and starts it. Everyone else sees the game and its options as the room holds them,
	// and that they wait for the host. Who's in the room shows too, bots included. Every choice is an
	// action the room decides on: what shows is the room's lobby, and a refusal says why, with "Try
	// again" for one that got no answer.
	import {
		Button,
		ChoiceGroup,
		createLobbyRequests,
		LobbyPlayers,
		localeName,
		RequestNote,
		type LobbyContext,
	} from '@partydita/game-kit';
	import {
		addBot,
		CONTENT_LOCALES,
		HIDE_WORD_MODES,
		IMPOSTOR_AUTO,
		IMPOSTOR_MIX,
		IMPOSTOR_PRESETS,
		removeBot,
		setRoomLocale,
		startGame,
		type ContentLocale,
		type ImpostorOptions,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import {
		CATEGORY_PACKS,
		categoryName,
		DISCUSSION_CHOICES,
		HIDE_WORD_NAMES,
		LAP_CHOICES,
		PACK_CATEGORIES,
		PRESET_NAMES,
		presetOf,
		presetRounds,
		PRESETS,
		regionName,
		regionPlayed,
		regionsOf,
		ROUND_CHOICES,
		SCALE_CHOICES,
		TURN_CHOICES,
		VOTE_CHOICES,
		withHeld,
		type CategoryPack,
	} from './choices';
	import { changeImpostor, holdsImpostor, IMPOSTOR, impostorOptionsOf } from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	const PACKS = Object.keys(CATEGORY_PACKS) as readonly CategoryPack[];

	const id = $props.id();
	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room } = given;
	const lobby = fromStore(room);
	const options = $derived(impostorOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === IMPOSTOR);
	const locale = $derived(lobby.current.contentLocale);
	const host = $derived(lobby.current.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
	const region = $derived(options && regionPlayed(options.region, locale));
	// The mix, and a category a newer server offers, which shows beside it, picked.
	const firstCategories = $derived(
		withHeld(
			[IMPOSTOR_MIX],
			options && categoryName(options.category) === 'category.other' ? options.category : undefined,
		),
	);
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const starting = $derived(asked.current.waiting.includes('start'));
	// The host's options open, in place of what they hold.
	let editing = $state(false);
	const status = $derived(
		hosting
			? picked
				? ''
				: t('lobby.pickFirst')
			: host === undefined
				? ''
				: t(picked ? 'lobby.waitHost' : 'lobby.waitPick', { name: host.name }),
	);

	// The room's lobby when an option's turn comes, with the one before it in: each is sent whole,
	// since an option left out takes its default.
	const change = (option: Partial<ImpostorOptions>): void => {
		requests.pick(
			'options',
			() => holdsImpostor(room.state, option),
			() => changeImpostor(room.state, option),
		);
	};

	const changeLocale = (locale: ContentLocale): void => {
		requests.pick(
			'locale',
			() => room.state.contentLocale === locale,
			() => setRoomLocale(locale),
		);
	};

	const start = (): void => {
		if (!starting) requests.send('start', startGame);
	};

	const count = (value: number): string =>
		value === IMPOSTOR_AUTO ? t('option.auto') : String(value);
	const seconds = (value: number): string =>
		value === IMPOSTOR_AUTO ? t('option.auto') : t('option.seconds', { seconds: value });
	const discussion = (value: number): string =>
		value === 0 ? t('option.noDiscussion') : t('option.seconds', { seconds: value });
	const scale = (value: number): string => t('option.scale', { scale: value });
	const yesNo = (value: boolean): string => t(value ? 'option.yes' : 'option.no');
	const category = (value: string): string => t(categoryName(value));

	// What the room holds, as everyone but the host editing it reads it.
	const held = $derived([
		{ label: t('lobby.language'), value: localeName(locale), lang: locale },
		...(options
			? [
					{ label: t('option.category'), value: category(options.category) },
					...(options.category === IMPOSTOR_MIX
						? [{ label: t('option.gamer'), value: yesNo(options.gamer) }]
						: []),
					{
						label: t('option.region'),
						value: t(regionName(region ?? options.region, locale)),
					},
					{ label: t('option.rounds'), value: count(options.rounds) },
					{ label: t('option.laps'), value: count(options.laps) },
					{ label: t('option.turn'), value: seconds(options.turnSec) },
					{ label: t('option.discussion'), value: discussion(options.discussionSec) },
					{ label: t('option.vote'), value: seconds(options.voteSec) },
					{ label: t('option.timeScale'), value: scale(options.timeScale) },
					{ label: t('option.hideWord'), value: t(HIDE_WORD_NAMES[options.hideWord]) },
				]
			: []),
	]);
</script>

<div class="lobby" aria-busy={asked.current.waiting.length > 0}>
	<!-- There while it says nothing, so that a screen reader reads it as it shows. -->
	<p class={{ status: true, said: status !== '' }} role="status">{status}</p>

	{#if hosting}
		<ChoiceGroup
			label={t('lobby.length')}
			choices={PRESETS}
			current={options && presetOf(options)}
			name={(preset) => t(PRESET_NAMES[preset])}
			detail={(preset) => {
				const rounds = presetRounds(preset);
				return rounds === IMPOSTOR_AUTO
					? t('lobby.roundsAuto')
					: t('lobby.presetRounds', { rounds });
			}}
			onpick={(preset) => change(IMPOSTOR_PRESETS[preset])}
		/>
		{#if picked}
			<div class="start">
				<Button big onclick={start}>{t(starting ? 'lobby.starting' : 'lobby.start')}</Button>
			</div>
		{/if}
	{/if}

	{#if note}
		<RequestNote {kit} {note} onRetry={requests.retry} />
	{/if}

	<LobbyPlayers
		{kit}
		members={lobby.current.members}
		bots={lobby.current.bots}
		onAddBot={() => requests.send('bots', addBot)}
		onRemoveBot={(bot) => requests.send('bots', () => removeBot(bot))}
	/>

	<section class="part" aria-labelledby="{id}-options">
		<h3 id="{id}-options">
			{#if hosting}
				<button
					type="button"
					class="fold"
					aria-expanded={editing}
					aria-controls="{id}-edit"
					onclick={() => (editing = !editing)}
				>
					{t('lobby.options')}
					<svg class={{ up: editing }} viewBox="0 0 24 24" aria-hidden="true">
						<path d="M6 9l6 6 6-6" />
					</svg>
				</button>
			{:else}
				{t('lobby.options')}
			{/if}
		</h3>
		{#if hosting && editing}
			<div class="edit" id="{id}-edit">
				<ChoiceGroup
					label={t('lobby.language')}
					choices={CONTENT_LOCALES}
					current={locale}
					name={localeName}
					lang={(choice) => choice}
					onpick={changeLocale}
				/>
				<ChoiceGroup
					label={t('option.category')}
					choices={firstCategories}
					current={options?.category}
					name={category}
					onpick={(choice) => change({ category: choice })}
				/>
				{#each PACKS as pack (pack)}
					<ChoiceGroup
						label={t(CATEGORY_PACKS[pack])}
						choices={PACK_CATEGORIES[pack]}
						current={options?.category}
						name={category}
						onpick={(choice) => change({ category: choice })}
					/>
				{/each}
				{#if options?.category === IMPOSTOR_MIX}
					<ChoiceGroup
						label={t('option.gamer')}
						choices={[true, false]}
						current={options.gamer}
						name={yesNo}
						onpick={(choice) => change({ gamer: choice })}
					/>
				{/if}
				<ChoiceGroup
					label={t('option.region')}
					choices={withHeld(regionsOf(locale), region)}
					current={region}
					name={(choice) => t(regionName(choice, locale))}
					onpick={(choice) => change({ region: choice })}
				/>
				<ChoiceGroup
					label={t('option.rounds')}
					choices={withHeld(ROUND_CHOICES, options?.rounds)}
					current={options?.rounds}
					name={count}
					onpick={(choice) => change({ rounds: choice })}
				/>
				<ChoiceGroup
					label={t('option.laps')}
					choices={withHeld(LAP_CHOICES, options?.laps)}
					current={options?.laps}
					name={count}
					onpick={(choice) => change({ laps: choice })}
				/>
				<ChoiceGroup
					label={t('option.turn')}
					choices={withHeld(TURN_CHOICES, options?.turnSec)}
					current={options?.turnSec}
					name={seconds}
					onpick={(choice) => change({ turnSec: choice })}
				/>
				<ChoiceGroup
					label={t('option.discussion')}
					choices={withHeld(DISCUSSION_CHOICES, options?.discussionSec)}
					current={options?.discussionSec}
					name={discussion}
					onpick={(choice) => change({ discussionSec: choice })}
				/>
				<ChoiceGroup
					label={t('option.vote')}
					choices={withHeld(VOTE_CHOICES, options?.voteSec)}
					current={options?.voteSec}
					name={seconds}
					onpick={(choice) => change({ voteSec: choice })}
				/>
				<ChoiceGroup
					label={t('option.timeScale')}
					choices={withHeld(SCALE_CHOICES, options?.timeScale)}
					current={options?.timeScale}
					name={scale}
					onpick={(choice) => change({ timeScale: choice })}
				/>
				<ChoiceGroup
					label={t('option.hideWord')}
					choices={HIDE_WORD_MODES}
					current={options?.hideWord}
					name={(choice) => t(HIDE_WORD_NAMES[choice])}
					onpick={(choice) => change({ hideWord: choice })}
				/>
			</div>
		{:else}
			<dl class="held">
				{#each held as row (row.label)}
					<div>
						<dt>{row.label}</dt>
						<dd lang={'lang' in row ? row.lang : undefined}>{row.value}</dd>
					</div>
				{/each}
			</dl>
		{/if}
	</section>
</div>

<style>
	/* As wide as a phone's screen, and no wider than reads well on a computer's, its parts each
	   under the one before. */
	.lobby {
		display: flex;
		flex-direction: column;
		gap: 16px;
		box-sizing: border-box;
		width: 100%;
		max-width: 560px;
		text-align: start;
	}

	p {
		margin: 0;
	}

	/* Saying nothing, it takes no room: its height is none, and its margin takes back the gap. */
	.status:not(.said) {
		margin-bottom: -16px;
	}

	.start {
		display: flex;
	}

	.part {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	h3 {
		margin: 0;
		font-size: 1rem;
	}

	.fold {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-height: 44px;
		padding: 0 12px 0 0;
		border: 0;
		border-radius: 22px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	@media (hover: hover) {
		.fold:hover {
			background: rgb(255 255 255 / 15%);
		}
	}

	.fold:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .fold:focus:not(:focus-visible) {
		outline: none;
	}

	.fold svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 0.2s ease-out;
	}

	.fold svg.up {
		transform: rotate(180deg);
	}

	@media (prefers-reduced-motion: reduce) {
		.fold svg {
			transition: none;
		}
	}

	.edit {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}

	/* Each option over what the room holds for it, in two columns down to a phone 320px wide. */
	.held {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
		gap: 8px 16px;
		margin: 0;
	}

	.held div {
		display: flex;
		flex-direction: column;
	}

	dt {
		font-size: 0.75rem;
		opacity: 0.8;
	}

	dd {
		margin: 0;
		font-weight: 600;
	}
</style>
