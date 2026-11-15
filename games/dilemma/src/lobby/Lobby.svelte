<script lang="ts">
	// Dilemma's lobby, wherever it's launched from, before a game, as the production client's and laid
	// out as Hidden Word's: who's in the room, then the game's card, with its line and its rules, and
	// for the host its pace, the dilemmas' language and, closed until opened, the advanced options, how
	// many dilemmas and the time to pick; everyone else reads the pace and the dilemmas' language. The
	// host's "Start" stays at the foot, and everyone else reads who starts it. Every choice is an action the room decides on: what shows is the room's lobby, and a
	// refusal says why, with "Try again" for one that got no answer.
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
		type LobbyContext,
		type Pace,
	} from '@partydita/game-kit';
	import {
		addBot,
		CONTENT_LOCALES,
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
	flush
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
					onpick={pickPace}
				/>
				<div class="language">
					<span class="name" aria-hidden="true">{kit('kit.gameLanguage')}</span>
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
						<span class="label" aria-hidden="true">{t('option.dilemmas')}</span>
						<Segmented
							label={t('option.dilemmas')}
							choices={DILEMMA_CHOICES}
							current={options.dilemmas}
							onpick={(dilemmas) => change({ dilemmas })}
						/>
						<span class="label spaced" aria-hidden="true">{t('option.pickSec')}</span>
						<Segmented
							label={t('option.pickSec')}
							choices={PICK_CHOICES}
							current={options.pickSec}
							name={secondsName}
							onpick={(pickSec) => change({ pickSec })}
						/>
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

	.label {
		font: var(--ui-text-label);
	}

	.spaced {
		margin-top: var(--ui-space-4);
	}

	.label + :global(.segmented) {
		margin-top: var(--ui-space-2);
	}

	/* Named as the pace is, over its choices. */
	.language {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-2);
	}

	.name {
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
		font: var(--ui-text-small);
		text-align: center;
	}
</style>
