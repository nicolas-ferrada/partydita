<script lang="ts">
	// The Zapping's screen, as the production client's: the match's banner, one row over every phase
	// but the podium, with the round, the player's match points, which open everyone's, and between
	// rounds the timer and the rules; the host skips the wheel's pick, or the round's game, and ends
	// the match between rounds, each asked first. Between rounds, the banner is the frame's header over
	// the spin or the standings, which come in again as the phase, the round or the spin changes; on
	// the podium, the header says the match is over. In a round, the banner stands over the round's
	// place, which takes the rest of the screen whole for the round's game, played there by the app,
	// and steps aside while the player types where the screen is cramped. A round's own layers leave
	// the banner out of reach, and the match's leave the round. While the room opens again, nothing
	// goes out. A refusal says why under the banner, and on the podium at its foot, and the host's
	// skip goes once more where it came too soon after the wheel's spin. The match's games are named
	// by the app, and one this version doesn't have is "a game". The standings and the podium play
	// their sounds as news. The match asks for the screen's height from its first spin to its podium,
	// and the strip over it is glad for each round's first at the standings, and for the match's
	// winners on the podium. One who watches a round follows one of its people, under the banner,
	// and the standings say how that one did in it (follow.ts).
	import {
		ActionNote,
		chipTotalOf,
		EndGameButton,
		EndGameDialog,
		Frame,
		Header,
		IconButton,
		ICONS,
		inertWhile,
		namesOf,
		returnFocus,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		sheetOf,
		standingsIn,
		Theme,
		type RoundsContext,
		type Timers,
		type Who,
	} from '@partydita/game-kit';
	import { COLUMN_WIDTH } from '@partydita/game-kit/column';
	import { watchVisible } from '@partydita/game-kit/keyboard';
	import { endGame, shuffleFinish, shuffleSkip, type Action } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { askShuffle, type AskKind } from './asks';
	import { bannerOf, enterOf, gameNameOf, labelOf, type Banner as Shown } from './banner';
	import { cueStrip } from './cues';
	import { followable, followLineOf, followNow, followResultOf, followTap } from './follow';
	import { needsHeight } from './height';
	import Banner from './parts/Banner.svelte';
	import Follow from './parts/Follow.svelte';
	import SkipDialog from './parts/SkipDialog.svelte';
	import GameOver from './phases/GameOver.svelte';
	import Round from './phases/Round.svelte';
	import Spin from './phases/Spin.svelte';
	import Standings from './phases/Standings.svelte';
	import { sayRefusal } from './refusals';
	import { screenOf } from './screen';
	import { skipOnceMore } from './skip';
	import { shuffleSounds } from './sounds';
	import { lastRoundOf } from './standings';
	import type { en } from './texts/en';

	let { context }: { context: RoundsContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit, games } = given;
	const room = fromStore(given.room);
	const covered = fromStore(given.rounds.covered);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);

	// On a phone, the strip stays its band through the whole match, whatever each round's game asks:
	// one ask from the first spin to the podium.
	const tall = $derived(needsHeight(game));
	$effect(() => (tall ? given.claimHeight() : undefined));

	const cue = cueStrip(given.strip);
	$effect(() => cue(game));

	// The match's asks, through which the host's skip goes once more where the room found it too soon
	// after the wheel's spin, until the screen goes.
	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (id) => window.clearTimeout(id),
	};
	const actions = skipOnceMore(given.act, {
		clock: given.clock,
		timers,
		spunAt: () => game?.view.spinAt ?? null,
	});
	$effect(() => actions.stop);
	const asks = askShuffle(actions.act);
	const asked = fromStore(asks);
	const banner = $derived(game && bannerOf(game, screen.hosting));
	const label = $derived(game === null ? '' : labelOf(t, games, game));
	const nameOf = (id: string): string => gameNameOf(t, games, id);

	const names = namesOf(kit, () => screen);
	const who: Who = {
		kit,
		get you() {
			return screen.you;
		},
		seatOf: (id) => screen.seats.get(id),
		nameOf: names.nameOf,
	};

	const send = (kind: AskKind, action: Action<string>, atStep = true): void => {
		if (!screen.live) return;
		void asks.send(kind, action, screen.step, { atStep });
	};
	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	const sounds = shuffleSounds(given.sound);
	$effect(() => sounds.hear(screen));

	// A layer of the match's own over its screen: the rules, the skip or the end asked, or everyone's
	// points.
	let layer = $state<'rules' | 'skip' | 'end' | 'scores' | null>(null);
	const close = (): void => {
		layer = null;
	};
	// In a round, nothing else gives the focus back as a layer goes, as a frame does between rounds.
	returnFocus(() => layer !== null && game?.phase === 'round');

	// The game the host asked to skip, named as it was at the press, and the round it was for: a skip
	// never carries over to the next round, which the room refuses as too late.
	let skipping = $state<{ readonly name: string; readonly stage: number } | null>(null);
	const askSkip = (skip: string): void => {
		if (game === null) return;
		skipping = { name: nameOf(skip), stage: game.view.stage };
		layer = 'skip';
	};
	// Its round guards it, so it goes without the step: a round's game moving to its next phase
	// meanwhile mustn't lose it. One already on its way, as while it waits for the spin's guard, is
	// the host's yes: a second would only come too soon after the spin it brings.
	const skip = (): void => {
		if (skipping !== null && !waiting('skip')) send('skip', shuffleSkip(skipping), false);
	};

	// The player's match points, as the server counts them: one who isn't in the match has none, and
	// in the audience the seat's show once it has scored.
	const total = $derived(
		game === null ? null : chipTotalOf(screen, game.view.scores[screen.you] ?? 0),
	);
	const points = (count: number): string => t('points', { count });
	const sheet = $derived(
		game === null ? [] : sheetOf(standingsIn(game.view, { audience: 'scores' }), who),
	);

	// While the player types in a round where the screen is tight (game-kit's keyboard follow), the
	// banner steps aside, as the strip does; or on a phone turned sideways, where it shares the round's
	// header's row, where the screen is cramped, as that header does.
	let tight = $state(false);
	let cramped = $state(false);
	const watch = (node: HTMLElement): (() => void) =>
		watchVisible(node, (visible) => {
			tight = visible.tight;
			cramped = visible.cramped;
		});

	// On a phone turned sideways, the banner shares the row of the round's own header, which it tells
	// how wide and how tall it is, for the round's frame to leave it the room.
	let bannerWidth = $state(0);
	let bannerHeight = $state(0);

	// Whom the player follows while they watch a round: drawn as the screen comes, and kept, or drawn
	// anew, as the room changes, from the one last followed; or whom a tap on a face asks for.
	let kept: string | null = null;
	let followed = $derived.by(() => {
		kept = followNow(kept, screen, game, Math.random);
		return kept;
	});
	const people = $derived(
		followed !== null && game?.phase === 'round' ? followable(game.view.players, screen) : [],
	);
	const following = $derived(followed !== null && people.length > 0);
	const follow = (id: string): void => {
		kept = followTap(kept, id, people);
		followed = kept;
	};
	// How the one followed did in the round just played, at its standings.
	const followLine = $derived(
		followed !== null && game?.phase === 'standings'
			? {
					id: followed,
					line: followLineOf(
						t,
						names.nameOf(followed),
						followResultOf(lastRoundOf(game.view), followed),
					),
				}
			: null,
	);

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet bannerOver(shown: Shown)}
	<Banner
		{t}
		{kit}
		clock={given.clock}
		banner={shown}
		{label}
		deadline={screen.deadline}
		{total}
		{points}
		scoresOpen={layer === 'scores'}
		ending={!screen.live || waiting('end')}
		onscores={() => (layer = 'scores')}
		onrules={() => (layer = 'rules')}
		onskip={() => {
			if (shown.skip !== null) askSkip(shown.skip);
		}}
		onend={() => (layer = 'end')}
	/>
	{@render note()}
{/snippet}

{#snippet note()}
	<ActionNote
		{kit}
		note={asked.current.note}
		step={screen.step}
		say={(refusal) => sayRefusal(kit, refusal)}
		onretry={asks.retry}
	/>
{/snippet}

{#snippet layers()}
	{#if layer === 'rules'}
		<RulesDialog
			{kit}
			rules={[t('rule1'), t('rule2'), t('rule3')]}
			claimBack={given.claimBack}
			onclose={close}
		/>
	{:else if layer === 'skip' && skipping !== null}
		<SkipDialog
			{t}
			{kit}
			game={skipping.name}
			disabled={!screen.live}
			claimBack={given.claimBack}
			onclose={close}
			onskip={skip}
		/>
	{:else if layer === 'end'}
		<EndGameDialog
			{kit}
			disabled={!screen.live}
			claimBack={given.claimBack}
			onclose={close}
			onend={() => send('end', endGame())}
		/>
	{:else if layer === 'scores'}
		<ScoreSheet {kit} rows={sheet} {points} claimBack={given.claimBack} onclose={close} />
	{/if}
{/snippet}

<div class="shuffle" out:fade={{ duration: exit() }}>
	{#if game?.phase === 'round' && banner}
		<Theme>
			<div class={{ match: true, tight, cramped }} {@attach watch}>
				<!-- Out of reach while a layer covers it, by hand where the browser has no inert. -->
				<div class="screen" {@attach inertWhile(layer !== null)}>
					<!-- The banner, out of reach too while a layer of the round's own covers the round. -->
					<header
						class={{ head: true, covered: covered.current, following }}
						style:max-width="var(--kit-column, {COLUMN_WIDTH}px)"
						{@attach inertWhile(covered.current)}
					>
						<div class="said" bind:offsetWidth={bannerWidth} bind:offsetHeight={bannerHeight}>
							{@render bannerOver(banner)}
						</div>
						{#if followed !== null && following}
							<Follow
								{t}
								{people}
								{followed}
								seatOf={who.seatOf}
								nameOf={names.nameOf}
								onfollow={follow}
							/>
						{/if}
					</header>
					<div
						class="place"
						data-beside={following ? undefined : ''}
						style:--kit-beside={following
							? undefined
							: `calc(${bannerWidth}px + var(--ui-space-3))`}
						style:--kit-over={following ? undefined : `${bannerHeight}px`}
					>
						<Round rounds={given.rounds} room={given.room} />
					</div>
				</div>
				{@render layers()}
			</div>
		</Theme>
	{:else}
		<Frame
			{kit}
			live={screen.live}
			crowd={screen.crowd}
			share={given.share}
			again={given.again}
			family={given.family}
			enter={game ? enterOf(game) : ''}
			fill={game?.phase === 'spin'}
			covered={layer !== null}
			{layers}
		>
			{#snippet header()}
				{#if banner}
					{@render bannerOver(banner)}
				{:else}
					<Header
						{kit}
						title={game === null ? '' : t('phase.game_over')}
						deadline={screen.deadline}
						urgentUnder={0}
						clock={given.clock}
					>
						{#snippet score()}
							{#if game}
								<ScoreChip
									{kit}
									{total}
									{points}
									expanded={layer === 'scores'}
									onopen={() => (layer = 'scores')}
								/>
							{/if}
						{/snippet}
						{#snippet help()}
							<IconButton
								icon={ICONS.help}
								label={kit('kit.rules')}
								haspopup="dialog"
								onclick={() => (layer = 'rules')}
							/>
							{#if screen.hosting}
								<EndGameButton
									{kit}
									disabled={!screen.live || waiting('end')}
									onclick={() => (layer = 'end')}
								/>
							{/if}
						{/snippet}
					</Header>
				{/if}
			{/snippet}

			{#if game === null}
				<p class="unknown">{t('unknown')}</p>
				{@render note()}
			{:else if game.phase === 'spin'}
				<Spin
					{t}
					{games}
					view={game.view}
					clock={given.clock}
					{sounds}
					preload={(id) => given.rounds.preload(id)}
				/>
			{:else if game.phase === 'standings'}
				<Standings
					{t}
					{kit}
					view={game.view}
					game={nameOf(lastRoundOf(game.view).game)}
					seatOf={who.seatOf}
					labelOf={(id) => names.labelOf(id, { away: false })}
					{points}
					follow={followLine}
				/>
			{:else if game.phase === 'game_over'}
				<GameOver
					{t}
					{kit}
					clock={given.clock}
					view={game.view}
					deadline={screen.deadline}
					seatOf={who.seatOf}
					nameOf={names.nameOf}
					labelOf={(id) => names.labelOf(id, { away: false })}
					gameNameOf={nameOf}
					{points}
					leading={screen.leading}
					watching={screen.watching}
					disabled={!screen.live || waiting('finish')}
					onback={() => send('finish', shuffleFinish())}
					{note}
				/>
			{/if}
		</Frame>
	{/if}
</div>

<style>
	/* The game's whole place under the strip, which its frame, or the match and its round, fill. */
	.shuffle {
		height: 100%;
	}

	/* A round: the banner over the round's place, on the background's gradient, whose top the round's
	   own frame starts on, so that nothing shows where one meets the other. */
	.match {
		position: relative;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		background: var(--ui-sky);
		white-space: normal;
	}

	.screen {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
	}

	/* At a frame's sides, a phone's or a computer's, over the round's own header. */
	.head {
		box-sizing: border-box;
		flex: none;
		width: 100%;
		margin: 0 auto;
		padding: var(--ui-space-2) var(--ui-space-4) 0;
	}

	:global(html[data-layout='computer']) .head {
		padding: var(--ui-space-4) var(--ui-space-7) 0;
	}

	/* On a phone turned sideways, whose height is short, over the round's place, in the row of the
	   round's own header, at its start: no wider than leaves that header its timer and its "?", its
	   words cut short before that. While a layer of the round's own shows, it goes under the round.
	   With whom the player follows at its right, it keeps a row of its own over the round. */
	:global(html[data-sideways]) .head:not(.following) {
		position: absolute;
		z-index: 1;
		inset: 0 0 auto;
		padding: var(--ui-space-2) var(--ui-space-2) 0;
		pointer-events: none;
	}

	:global(html[data-sideways]) .head.following {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		column-gap: var(--ui-space-4);
		align-items: center;
		padding: var(--ui-space-2) var(--ui-space-2) 0;
	}

	:global(html[data-sideways]) .head.covered:not(.following) {
		z-index: auto;
	}

	:global(html[data-sideways]) .head:not(.following) .said {
		width: max-content;
		max-width: 52%;
		pointer-events: auto;
	}

	/* The round's place: the rest of the screen, whole, with no room around it, since the round's game
	   draws its own frame there. */
	.place {
		position: relative;
		flex: 1;
		min-height: 0;
	}

	/* Tight, or cramped sideways, the banner steps aside, and the round has what the keyboard leaves. */
	.cramped .head,
	:global(html:not([data-sideways])) .tight .head {
		display: none;
	}

	.unknown {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		text-align: center;
	}
</style>
