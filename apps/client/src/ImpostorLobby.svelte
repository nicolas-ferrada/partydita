<script lang="ts">
	// The Impostor's table before a game. The host picks how long it plays from a preset, opens the
	// options to pick each one and the language of its words, adds and removes bots, and starts it.
	// Everyone else sees the game and its options as the room holds them, and that they wait for the
	// host. Who's in the room shows too, bots included. Every choice is an action the room decides
	// on: what shows is the room's view, and a refusal says why, with "Try again" for one that got
	// no answer.
	import { localeName, type RoomConnection, type RoomSnapshot } from '@partydita/core';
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
	import { Button, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import ChoiceGroup from './ChoiceGroup.svelte';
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
	} from './impostorChoices';
	import { createLobbyRequests } from './lobbyRequests';
	import MemberFace from './MemberFace.svelte';
	import { tagsOf } from './roomMembers';
	import {
		changeImpostor,
		holdsImpostor,
		IMPOSTOR,
		impostorOptionsOf,
		lobbyOf,
	} from './tableLobby';

	let {
		i18n,
		room,
		connection,
	}: {
		i18n: I18n;
		/** The room as the stay has it now. */
		room: RoomSnapshot;
		/** The stay in the room, which sends each choice. */
		connection: RoomConnection;
	} = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	const PACKS = Object.keys(CATEGORY_PACKS) as readonly CategoryPack[];

	const id = $props.id();
	const lobby = $derived(lobbyOf(room, IMPOSTOR));
	const options = $derived(impostorOptionsOf(room));
	const picked = $derived(lobby.selected === IMPOSTOR);
	const locale = $derived(lobby.contentLocale);
	const region = $derived(options && regionPlayed(options.region, locale));
	// The mix, and a category a newer server offers, which shows beside it, picked.
	const firstCategories = $derived(
		withHeld(
			[IMPOSTOR_MIX],
			options && categoryName(options.category) === 'impostor.category.other'
				? options.category
				: undefined,
		),
	);
	// For as long as the panel shows: one stay's.
	const requests = untrack(() => createLobbyRequests<Ask>((action) => connection.act(action)));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const starting = $derived(asked.current.waiting.includes('start'));
	// The host's options open, in place of what they hold.
	let editing = $state(false);
	const bots = $derived(lobby.members.some((member) => member.bot));
	const status = $derived(
		lobby.host
			? picked
				? ''
				: i18n.t('lobby.pickFirst')
			: lobby.hostName === undefined
				? ''
				: i18n.t(picked ? 'lobby.waitHost' : 'lobby.waitPick', { name: lobby.hostName }),
	);

	// The room when an option's turn comes, with the one before it in: each is sent whole, since an
	// option left out takes its default.
	const latest = (): RoomSnapshot | undefined => {
		const now = connection.state;
		return 'room' in now ? now.room : undefined;
	};

	const change = (option: Partial<ImpostorOptions>): void => {
		requests.pick(
			'options',
			() => holdsImpostor(latest(), option),
			() => changeImpostor(latest(), option),
		);
	};

	const changeLocale = (locale: ContentLocale): void => {
		requests.pick(
			'locale',
			() => latest()?.view.contentLocale === locale,
			() => setRoomLocale(locale),
		);
	};

	const start = (): void => {
		if (!starting) requests.send('start', startGame);
	};

	const addOne = (): void => {
		requests.send('bots', addBot);
	};

	const count = (value: number): string =>
		value === IMPOSTOR_AUTO ? i18n.t('impostor.auto') : String(value);
	const seconds = (value: number): string =>
		value === IMPOSTOR_AUTO
			? i18n.t('impostor.auto')
			: i18n.t('impostor.seconds', { seconds: value });
	const discussion = (value: number): string =>
		value === 0 ? i18n.t('impostor.noDiscussion') : i18n.t('impostor.seconds', { seconds: value });
	const scale = (value: number): string => i18n.t('impostor.scale', { scale: value });
	const yesNo = (value: boolean): string => i18n.t(value ? 'impostor.yes' : 'impostor.no');
	const category = (value: string): string => i18n.t(categoryName(value));

	// What the room holds, as everyone but the host editing it reads it.
	const held = $derived([
		{ label: i18n.t('lobby.language'), value: localeName(locale), lang: locale },
		...(options
			? [
					{ label: i18n.t('impostor.category'), value: category(options.category) },
					...(options.category === IMPOSTOR_MIX
						? [{ label: i18n.t('impostor.gamer'), value: yesNo(options.gamer) }]
						: []),
					{
						label: i18n.t('impostor.region'),
						value: i18n.t(regionName(region ?? options.region, locale)),
					},
					{ label: i18n.t('impostor.rounds'), value: count(options.rounds) },
					{ label: i18n.t('impostor.laps'), value: count(options.laps) },
					{ label: i18n.t('impostor.turn'), value: seconds(options.turnSec) },
					{ label: i18n.t('impostor.discussion'), value: discussion(options.discussionSec) },
					{ label: i18n.t('impostor.vote'), value: seconds(options.voteSec) },
					{ label: i18n.t('impostor.timeScale'), value: scale(options.timeScale) },
					{ label: i18n.t('impostor.hideWord'), value: i18n.t(HIDE_WORD_NAMES[options.hideWord]) },
				]
			: []),
	]);
</script>

<div class="lobby" aria-busy={asked.current.waiting.length > 0}>
	<!-- There while it says nothing, so that a screen reader reads it as it shows. -->
	<p class={{ status: true, said: status !== '' }} role="status">{status}</p>

	{#if lobby.host}
		<ChoiceGroup
			label={i18n.t('lobby.length')}
			choices={PRESETS}
			current={options && presetOf(options)}
			name={(preset) => i18n.t(PRESET_NAMES[preset])}
			detail={(preset) => {
				const rounds = presetRounds(preset);
				return rounds === IMPOSTOR_AUTO
					? i18n.t('lobby.roundsAuto')
					: i18n.t('lobby.presetRounds', { rounds });
			}}
			onpick={(preset) => change(IMPOSTOR_PRESETS[preset])}
		/>
		{#if picked}
			<div class="start">
				<Button big onclick={start}>{i18n.t(starting ? 'lobby.starting' : 'lobby.start')}</Button>
			</div>
		{/if}
	{/if}

	{#if note}
		<div class="note" role="alert">
			<p>{i18n.t(note.kind === 'refused' ? note.text : 'lobby.noAnswer')}</p>
			{#if note.kind === 'unanswered'}
				<Button quiet onclick={requests.retry}>{i18n.t('failure.retry')}</Button>
			{/if}
		</div>
	{/if}

	<section class="part" aria-labelledby="{id}-players">
		<h3 id="{id}-players">{i18n.t('lobby.players')}</h3>
		<ul class="members">
			{#each lobby.members as member (member.id)}
				{@const tags = tagsOf(member)}
				{@const removable = member.bot && lobby.host && lobby.bots !== undefined}
				<li class={{ member: true, away: member.away, removable }}>
					<MemberFace {i18n} {member} size={28} />
					<span class="who">
						<span class="name">{member.name}</span>
						{#if tags.length > 0}
							<span class="tags">{tags.map((tag) => i18n.t(tag)).join(' · ')}</span>
						{/if}
					</span>
					{#if removable}
						<button
							type="button"
							class="drop"
							aria-label={i18n.t('member.removeBot', { name: member.name })}
							onclick={() => requests.send('bots', () => removeBot(member.id))}
						>
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
						</button>
					{/if}
				</li>
			{/each}
		</ul>
		{#if bots && lobby.bots?.watch}
			<p class="aside">{i18n.t('lobby.botsWatch')}</p>
		{/if}
		{#if lobby.host && lobby.bots?.more}
			<div class="add">
				<Button quiet onclick={addOne}>{i18n.t('lobby.addBot')}</Button>
			</div>
		{/if}
	</section>

	<section class="part" aria-labelledby="{id}-options">
		<h3 id="{id}-options">
			{#if lobby.host}
				<button
					type="button"
					class="fold"
					aria-expanded={editing}
					aria-controls="{id}-edit"
					onclick={() => (editing = !editing)}
				>
					{i18n.t('lobby.options')}
					<svg class={{ up: editing }} viewBox="0 0 24 24" aria-hidden="true">
						<path d="M6 9l6 6 6-6" />
					</svg>
				</button>
			{:else}
				{i18n.t('lobby.options')}
			{/if}
		</h3>
		{#if lobby.host && editing}
			<div class="edit" id="{id}-edit">
				<ChoiceGroup
					label={i18n.t('lobby.language')}
					choices={CONTENT_LOCALES}
					current={locale}
					name={localeName}
					lang={(choice) => choice}
					onpick={changeLocale}
				/>
				<ChoiceGroup
					label={i18n.t('impostor.category')}
					choices={firstCategories}
					current={options?.category}
					name={category}
					onpick={(choice) => change({ category: choice })}
				/>
				{#each PACKS as pack (pack)}
					<ChoiceGroup
						label={i18n.t(CATEGORY_PACKS[pack])}
						choices={PACK_CATEGORIES[pack]}
						current={options?.category}
						name={category}
						onpick={(choice) => change({ category: choice })}
					/>
				{/each}
				{#if options?.category === IMPOSTOR_MIX}
					<ChoiceGroup
						label={i18n.t('impostor.gamer')}
						choices={[true, false]}
						current={options.gamer}
						name={yesNo}
						onpick={(choice) => change({ gamer: choice })}
					/>
				{/if}
				<ChoiceGroup
					label={i18n.t('impostor.region')}
					choices={withHeld(regionsOf(locale), region)}
					current={region}
					name={(choice) => i18n.t(regionName(choice, locale))}
					onpick={(choice) => change({ region: choice })}
				/>
				<ChoiceGroup
					label={i18n.t('impostor.rounds')}
					choices={withHeld(ROUND_CHOICES, options?.rounds)}
					current={options?.rounds}
					name={count}
					onpick={(choice) => change({ rounds: choice })}
				/>
				<ChoiceGroup
					label={i18n.t('impostor.laps')}
					choices={withHeld(LAP_CHOICES, options?.laps)}
					current={options?.laps}
					name={count}
					onpick={(choice) => change({ laps: choice })}
				/>
				<ChoiceGroup
					label={i18n.t('impostor.turn')}
					choices={withHeld(TURN_CHOICES, options?.turnSec)}
					current={options?.turnSec}
					name={seconds}
					onpick={(choice) => change({ turnSec: choice })}
				/>
				<ChoiceGroup
					label={i18n.t('impostor.discussion')}
					choices={withHeld(DISCUSSION_CHOICES, options?.discussionSec)}
					current={options?.discussionSec}
					name={discussion}
					onpick={(choice) => change({ discussionSec: choice })}
				/>
				<ChoiceGroup
					label={i18n.t('impostor.vote')}
					choices={withHeld(VOTE_CHOICES, options?.voteSec)}
					current={options?.voteSec}
					name={seconds}
					onpick={(choice) => change({ voteSec: choice })}
				/>
				<ChoiceGroup
					label={i18n.t('impostor.timeScale')}
					choices={withHeld(SCALE_CHOICES, options?.timeScale)}
					current={options?.timeScale}
					name={scale}
					onpick={(choice) => change({ timeScale: choice })}
				/>
				<ChoiceGroup
					label={i18n.t('impostor.hideWord')}
					choices={HIDE_WORD_MODES}
					current={options?.hideWord}
					name={(choice) => i18n.t(HIDE_WORD_NAMES[choice])}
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

	.note {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px 12px;
		padding: 8px 12px;
		border-radius: 12px;
		background: rgb(255 255 255 / 10%);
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

	.members {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* A member: their face, and their name over what they are, on a pill, with the host's way to
	   take a bot out at its end. */
	.member {
		display: flex;
		align-items: center;
		gap: 8px;
		box-sizing: border-box;
		min-height: 44px;
		max-width: 100%;
		padding: 4px 12px 4px 6px;
		border-radius: 22px;
		background: rgb(255 255 255 / 10%);
	}

	.member.removable {
		padding-right: 0;
	}

	.who {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.2;
	}

	.name,
	.tags {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.name {
		font-weight: 600;
	}

	.member.away .name {
		opacity: 0.7;
	}

	.tags {
		font-size: 0.75rem;
		opacity: 0.8;
	}

	.drop,
	.fold {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
		/* No double-tap zoom, so a tap acts at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.drop {
		flex: none;
		width: 44px;
		height: 44px;
		border-radius: 50%;
	}

	.fold {
		gap: 4px;
		min-height: 44px;
		padding: 0 12px 0 0;
		border-radius: 22px;
		font-weight: 700;
	}

	@media (hover: hover) {
		.drop:hover,
		.fold:hover {
			background: rgb(255 255 255 / 15%);
		}
	}

	.drop:focus,
	.fold:focus {
		outline: 3px solid #0b62d6;
		outline-offset: 2px;
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do, as on every button. */
	:global(html:not([data-gamepad])) .drop:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .fold:focus:not(:focus-visible) {
		outline: none;
	}

	.drop svg,
	.fold svg {
		width: 18px;
		height: 18px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.fold svg {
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

	.aside {
		font-size: 0.875rem;
		opacity: 0.85;
	}

	.add {
		display: flex;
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
