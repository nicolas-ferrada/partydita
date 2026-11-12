<script lang="ts">
	// Hidden Word's lobby, wherever it's launched from, before a game, as the production client's:
	// who's in the room, then the game's card, with its line and its rules, and for the host its pace,
	// the words' language and, closed until opened, the advanced options; everyone else reads the pace
	// and the words' language. The host's "Start" stays at the foot, and everyone else reads who
	// starts it. Every choice is an action the room decides on: what shows is the room's lobby, and a
	// refusal says why, with "Try again" for one that got no answer.
	import {
		Card,
		createLobbyRequests,
		Fold,
		IconButton,
		ICONS,
		inertWhile,
		LobbyPlayers,
		localeName,
		PacePicker,
		paceSummary,
		RequestNote,
		returnFocus,
		RulesDialog,
		Segmented,
		StartBar,
		SummaryLine,
		Theme,
		type LobbyContext,
		type Pace,
	} from '@partydita/game-kit';
	import {
		addBot,
		CONTENT_LOCALES,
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
	const locale = $derived(lobby.current.contentLocale);
	const host = $derived(lobby.current.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
	const pace = $derived(options && paceOf(options));
	const requests = createLobbyRequests<Ask>((action) => given.act(action));
	const asked = fromStore(requests);
	const note = $derived(asked.current.note);
	const starting = $derived(asked.current.waiting.includes('start'));
	// The rules over the lobby, by the line that opened them: where they sit from the lobby's top.
	let rules = $state<number | null>(null);
	let place: HTMLElement | undefined;
	const hold = (node: HTMLElement): (() => void) => {
		place = node;
		return () => (place = undefined);
	};
	returnFocus(() => rules !== null);
	const openRules = (event: MouseEvent): void => {
		const from = (event.currentTarget as HTMLElement | null)?.getBoundingClientRect().top ?? 0;
		rules = Math.max(0, from - (place?.getBoundingClientRect().top ?? 0));
	};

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

<Theme>
	<div class="place" {@attach hold}>
		<!-- Out of reach under its rules, by hand where the browser has no inert. -->
		<div
			class="lobby"
			aria-busy={asked.current.waiting.length > 0}
			{@attach inertWhile(rules !== null)}
		>
			<div class="cards">
				<LobbyPlayers
					{kit}
					members={lobby.current.members}
					bots={lobby.current.bots}
					onAddBot={() => requests.send('bots', addBot)}
					onRemoveBot={(bot) => requests.send('bots', () => removeBot(bot))}
				/>

				<Card>
					<div class="tile">
						<p class="description">{t('description')}</p>
						<IconButton
							icon={ICONS.help}
							label={kit('kit.rules')}
							size={16}
							haspopup="dialog"
							onclick={openRules}
						/>
					</div>
					{#if hosting}
						<div class="host">
							<PacePicker
								{kit}
								minutes={PACE_MINUTES}
								current={picked ? (pace ?? null) : undefined}
								onpick={pickPace}
							/>
							<div class="language">
								<span class="muted" aria-hidden="true">{kit('kit.gameLanguage')}</span>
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
									<span class="label" aria-hidden="true">{t('option.words')}</span>
									<Segmented
										label={t('option.words')}
										choices={WORD_CHOICES}
										current={options.words}
										tight
										onpick={(words) => change({ words })}
									/>
									<span class="label spaced" aria-hidden="true">{t('option.turnSec')}</span>
									<Segmented
										label={t('option.turnSec')}
										choices={HIDDEN_WORD_TURN_SECONDS}
										current={options.turnSec}
										name={turnName}
										tight
										onpick={(turnSec) => change({ turnSec })}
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
				</Card>

				{#if note}
					<RequestNote {kit} {note} onRetry={requests.retry} />
				{/if}
			</div>

			<StartBar {kit} {hosting} host={host?.name} disabled={!picked || starting} onstart={start}>
				{#snippet reason()}
					{#if !picked}
						<p class="reason">{t('lobby.pickGame')}</p>
					{/if}
				{/snippet}
			</StartBar>
		</div>
		{#if rules !== null}
			<RulesDialog
				{kit}
				rules={[t('rule1'), t('rule2'), t('rule3')]}
				top={rules}
				claimBack={given.claimBack}
				onclose={() => (rules = null)}
			/>
		{/if}
	</div>
</Theme>

<style>
	/* What the rules show over, as far down as the lobby goes. */
	.place {
		position: relative;
		display: flex;
		justify-content: center;
		width: 100%;
	}

	/* As wide as the production client's lobby, its cards each under the one before, and its start
	   at the foot. Where the page gives a game's column more room (game-kit's --kit-column), as a
	   table on a wide screen does, it's as wide as that column, and its cards sit side by side where
	   two fit, each about as wide as a phone. */
	.lobby {
		display: flex;
		flex-direction: column;
		box-sizing: border-box;
		width: 100%;
		max-width: var(--kit-column, 460px);
		text-align: start;
	}

	.cards {
		display: flex;
		flex-flow: row wrap;
		gap: var(--ui-space-4);
		padding-bottom: var(--ui-space-4);
	}

	.cards > :global(*) {
		flex: 1 1 340px;
		min-width: 0;
	}

	p {
		margin: 0;
	}

	.tile {
		display: flex;
		align-items: flex-start;
		gap: var(--ui-space-2);
		padding: 2px 0 2px 2px;
	}

	.description {
		flex: 1;
		align-self: center;
		color: var(--kit-muted);
		font: var(--ui-text-small);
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
		margin-top: var(--ui-space-3);
	}

	.label + :global(.segmented) {
		margin-top: var(--ui-space-1);
	}

	.language {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-2);
	}

	.muted {
		color: var(--kit-muted);
	}

	.summary {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-2);
		margin-top: var(--ui-space-1);
	}

	.reason {
		margin-top: var(--ui-space-2);
		color: var(--kit-muted);
		text-align: center;
	}
</style>
