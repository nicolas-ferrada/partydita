<script lang="ts">
	// Tutti Frutti's lobby, wherever it's launched from, before a game, as the production client's:
	// who's in the room, then the game's card, with its line and its rules, and for the host its pace,
	// the gamer categories, the words' language and, closed until opened, the advanced options;
	// everyone else reads the pace and the words' language. The host's "Start" stays at the foot, and
	// everyone else reads who starts it. Every choice is an action the room decides on: what shows is
	// the room's lobby, and a refusal says why, with "Try again" for one that got no answer.
	import {
		createLobbyRequests,
		Fold,
		ICONS,
		LobbyLayout,
		localeName,
		PacePicker,
		paceSummary,
		Segmented,
		SummaryLine,
		Switch,
		type LobbyContext,
	} from '@partydita/game-kit';
	import {
		addBot,
		CONTENT_LOCALES,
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
	import { PACE_MINUTES, paceOf } from './choices';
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
	const locale = $derived(lobby.current.contentLocale);
	const host = $derived(lobby.current.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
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
		{#if hosting}
			<div class="host">
				<PacePicker
					{kit}
					minutes={PACE_MINUTES}
					current={picked ? (pace ?? null) : undefined}
					onpick={(next) => edit({ kind: 'pace', pace: next })}
				/>
				{#if options}
					<Switch
						title={t('lobby.gamer')}
						subtitle={t('lobby.gamerHint')}
						on={options.gamer}
						onpick={(gamer) => edit({ kind: 'set', options: { gamer } })}
					/>
				{/if}
				<div class="language">
					<span class="label" aria-hidden="true">{kit('kit.gameLanguage')}</span>
					<Segmented
						label={kit('kit.gameLanguage')}
						choices={CONTENT_LOCALES}
						current={locale}
						name={localeName}
						lang={(choice) => choice}
						onpick={changeLocale}
					/>
				</div>
				{#if options}
					<Fold title={kit('kit.advanced')}>
						<Advanced {t} {kit} {options} onedit={edit} />
					</Fold>
				{/if}
			</div>
		{:else}
			<div class="summary">
				{#if options}
					<SummaryLine
						icon={ICONS.schedule}
						text={paceSummary(kit, pace ? { pace, minutes: PACE_MINUTES[pace] } : null)}
					/>
				{/if}
				<SummaryLine
					icon={ICONS.translate}
					text={kit(locale === 'es' ? 'kit.gameInEs' : 'kit.gameInEn')}
				/>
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

	.host {
		display: flex;
		flex-direction: column;
		margin-top: var(--ui-space-1);
	}

	/* As the pace's name over its choice. */
	.language {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-2);
	}

	.label {
		font: var(--ui-text-label);
	}

	.summary {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-1);
	}

	.reason {
		margin-top: var(--ui-space-2);
		color: var(--ui-muted);
		text-align: center;
	}
</style>
