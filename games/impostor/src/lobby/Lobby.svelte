<script lang="ts">
	// The Impostor's lobby, wherever it's launched from, before a game, as the production client's:
	// who's in the room, then the game's card, with its line and its rules, and for the host its pace,
	// where its words are from, the gamer categories, the words' language and, closed until opened,
	// the advanced options; everyone else reads the pace and the words' language. The host's "Start"
	// stays at the foot, and everyone else reads who starts it. Every choice is an action the room
	// decides on: what shows is the room's lobby, and a refusal says why, with "Try again" for one
	// that got no answer.
	import {
		Card,
		categoryIcon,
		createLobbyRequests,
		Dropdown,
		Fold,
		Icon,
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
		Stepper,
		SummaryLine,
		Switch,
		Theme,
		type LobbyContext,
		type Pace,
	} from '@partydita/game-kit';
	import {
		addBot,
		CONTENT_LOCALES,
		IMPOSTOR_AUTO,
		removeBot,
		selectImpostor,
		setRoomLocale,
		startGame,
		type ContentLocale,
		type ImpostorOptions,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import type { en } from '../texts/en';
	import {
		CATEGORY_CHOICES,
		categoryName,
		DISCUSSION_CHOICES,
		PACE_MINUTES,
		paceChange,
		paceDefaultsOf,
		paceOf,
		readPaceDefaults,
		regionName,
		regionPlayed,
		regionsOf,
		ROUND_CHOICES,
		SCALE_CHOICES,
		SCALE_NAMES,
		VOTE_CHOICES,
		withHeld,
	} from './choices';
	import { changeImpostor, holdsImpostor, IMPOSTOR, impostorOptionsOf } from './options';

	let { context }: { context: LobbyContext<typeof en> } = $props();

	/** What the lobby asks the room for. */
	type Ask = 'options' | 'locale' | 'bots' | 'start';

	/** The memory's key for what the last pace this device set left the room holding. */
	const PACE_KEY = 'pace';

	// The lobby's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, room, memory } = given;
	const lobby = fromStore(room);
	const options = $derived(impostorOptionsOf(lobby.current));
	const picked = $derived(lobby.current.selected?.id === IMPOSTOR);
	const locale = $derived(lobby.current.contentLocale);
	const host = $derived(lobby.current.members.find((member) => member.host));
	const hosting = $derived(host?.you ?? false);
	const region = $derived(options && regionPlayed(options.region, locale));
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

	// What the last pace this device set left the room holding, so that a change of one of the
	// options it sets reads as "Custom". It's taken once the room has answered the pace.
	let defaults = $state(readPaceDefaults(memory.get(PACE_KEY)));
	let pacing = $state<Pace | null>(null);
	$effect(() => {
		if (pacing === null || asked.current.waiting.includes('options') || !options) return;
		if (paceOf(options, undefined) === pacing) {
			defaults = paceDefaultsOf(options);
			memory.set(PACE_KEY, JSON.stringify(defaults));
		}
		pacing = null;
	});
	const pace = $derived(options && paceOf(options, defaults));

	// The room's lobby when an option's turn comes, with the one before it in: each is sent whole,
	// since an option left out takes its default.
	const change = (option: Partial<ImpostorOptions>): void => {
		requests.pick(
			'options',
			() => holdsImpostor(room.state, option),
			() => changeImpostor(room.state, option),
		);
	};

	// A pace sets every option but the region and the gamer categories: the rest take their
	// defaults. It goes again even when the room holds it, as a press on the picked one does.
	const setPace = (chosen: Pace): void => {
		pacing = chosen;
		requests.send('options', () =>
			selectImpostor(paceChange(chosen, impostorOptionsOf(room.state))),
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

	const seconds = (value: number): string => t('option.seconds', { seconds: value });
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
								onpick={setPace}
							/>
							{#if options && region !== undefined}
								<div class="row">
									<span class="label" aria-hidden="true">{t('lobby.wordsFrom')}</span>
									<Dropdown
										label={t('lobby.wordsFrom')}
										choices={withHeld(regionsOf(locale), region)}
										current={region}
										name={(choice) => t(regionName(choice, locale))}
										onpick={(choice) => change({ region: choice })}
									/>
								</div>
								<Switch
									title={t('lobby.gamer')}
									subtitle={t('lobby.gamerHint')}
									on={options.gamer}
									onpick={(on) => change({ gamer: on })}
								/>
							{/if}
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
									<span class="label" aria-hidden="true">{t('option.category')}</span>
									<Dropdown
										label={t('option.category')}
										choices={withHeld(CATEGORY_CHOICES, options.category)}
										current={options.category}
										name={(choice) => t(categoryName(choice))}
										onpick={(choice) => change({ category: choice })}
									>
										{#snippet item(choice)}
											<span class="category">
												{#if choice !== 'mix'}
													<Icon icon={categoryIcon(choice)} size={18} />
												{/if}
												<span>{t(categoryName(choice))}</span>
											</span>
										{/snippet}
									</Dropdown>
									<div class="gap"></div>
									<Stepper
										label={t('option.rounds')}
										values={withHeld(ROUND_CHOICES, options.rounds)}
										current={options.rounds}
										name={(rounds) =>
											rounds === IMPOSTOR_AUTO ? t('option.auto') : String(rounds)}
										less={kit('kit.less')}
										more={kit('kit.more')}
										onpick={(rounds) => change({ rounds })}
									/>
									<span class="label" aria-hidden="true">{t('option.discussion')}</span>
									<Segmented
										label={t('option.discussion')}
										choices={DISCUSSION_CHOICES}
										current={options.discussionSec}
										name={(value) => (value === 0 ? t('option.noDiscussion') : seconds(value))}
										tight
										onpick={(discussionSec) => change({ discussionSec })}
									/>
									<span class="label spaced" aria-hidden="true">{t('option.vote')}</span>
									<Segmented
										label={t('option.vote')}
										choices={VOTE_CHOICES}
										current={options.voteSec}
										name={seconds}
										onpick={(voteSec) => change({ voteSec })}
									/>
									<span class="label spaced" aria-hidden="true">{t('option.timers')}</span>
									<Segmented
										label={t('option.timers')}
										choices={SCALE_CHOICES}
										current={options.timeScale}
										name={(scale) => {
											const key = SCALE_NAMES[scale];
											return key === undefined ? String(scale) : t(key);
										}}
										onpick={(timeScale) => change({ timeScale })}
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
		gap: 16px;
		padding-bottom: 16px;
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
		gap: 8px;
		padding: 2px 0 2px 2px;
	}

	.description {
		flex: 1;
		align-self: center;
		color: var(--kit-muted);
		font-size: 13px;
	}

	.host {
		display: flex;
		flex-direction: column;
		margin-top: 4px;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-top: 10px;
	}

	.label {
		flex: none;
		font-size: 13px;
		font-weight: 600;
	}

	.row .label {
		max-width: 40%;
	}

	.spaced {
		margin-top: 8px;
	}

	.label + :global(.segmented) {
		margin-top: 4px;
	}

	.gap {
		height: 8px;
	}

	.language {
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin-top: 8px;
	}

	.muted {
		color: var(--kit-muted);
	}

	.category {
		display: flex;
		align-items: center;
		gap: 8px;
		min-width: 0;
	}

	.summary {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-top: 4px;
	}

	.reason {
		margin-top: 6px;
		color: var(--kit-muted);
		text-align: center;
	}
</style>
