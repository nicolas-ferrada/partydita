<script lang="ts">
	// Tutti Frutti's screen, as the production client's: in its frame, under a header with the
	// phase's title, the round, the round's letter, the player's points, the timer and the rules, the
	// phase the room is in, drawn from its public view and the player's own private one alone, coming
	// in as it changes. The host ends the game from the header, asked first. While the room opens
	// again, a banner says so and nothing goes out. A game that started while the player was in the
	// room shows its line over its first phase. While the players write their answers, the phone's
	// keyboard is followed, so that STOP!'s bar at the frame's foot sits above it; in the review and
	// the round's result, Ready's bar stands there for a player at the table. The strip over it
	// stands out who calls STOP!, points the objectors at who they object to and reacts as the game
	// goes, and as a round's result comes, its moment moves in on who won the round, which the ranking
	// waits for, and once it gives the screen back, a watermelon drops on whoever called STOP! too
	// soon. Its sounds play as the room's news comes, the draw's as it spins. Someone in the
	// room's audience writes its seat's sheet as their own, which the device keeps until the round's
	// writing ends.
	import {
		ActionNote,
		chipTotalOf,
		EndGameButton,
		EndGameDialog,
		followKeyboard,
		followMoments,
		Frame,
		Header,
		IconButton,
		ICONS,
		lowAndWide,
		namesOf,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		sheetOf,
		standingsIn,
		TICK_UNDER_SECONDS,
		type GameContext,
		type Timers,
	} from '@partydita/game-kit';
	import { endGame, tuttiFruttiResultReady, tuttiFruttiReviewReady } from '@partydita/protocol';
	import { untrack, type Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { createTuttiFruttiAsks, type AskKind } from './asks';
	import { cueStrip } from './cues';
	import { enterOf, headerOf } from './header';
	import { keptSheets } from './keptSheet';
	import { momentWords, roundMomentBetween } from './moment';
	import LetterBox from './parts/LetterBox.svelte';
	import PhaseTable from './parts/PhaseTable.svelte';
	import ReadyBar from './parts/ReadyBar.svelte';
	import CategoryDraw from './phases/CategoryDraw.svelte';
	import CategoryWrite from './phases/CategoryWrite.svelte';
	import GameOver from './phases/GameOver.svelte';
	import Review from './phases/Review.svelte';
	import RoundResult from './phases/RoundResult.svelte';
	import Writing from './phases/Writing.svelte';
	import type { Play } from './play';
	import { RANKING } from './ranked';
	import { sayRefusal } from './refusals';
	import { gainedOf } from './result';
	import { stepOf } from './review';
	import { screenOf } from './screen';
	import { tuttiFruttiSounds } from './sounds';
	import { tableIn } from './table';
	import type { en } from './texts/en';
	import { followWatermelon } from './watermelon';

	/**
	 * The least height of the game's place, in CSS pixels, where Ready stays at the frame's foot: the
	 * header, the tallest answer's card and the foot fit in it.
	 */
	const READY_FOOT_FROM = 480;

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const asks = createTuttiFruttiAsks(given.act);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
	// As a round of a match, whose banner over it says which round and holds the match's points, the
	// header shows neither the round's number nor the points.
	const asRound = $derived(room.current.asRound ?? false);
	const heading = $derived(game && headerOf(game, screen.deadline, asRound));

	const cue = cueStrip(given.strip);
	$effect(() => cue(game));

	// As the room's news comes, and the countdown's last seconds a few times a second, the writing's
	// while the player's sheet still waits on them, as the writing tells.
	const sounds = tuttiFruttiSounds(given.sound, given.clock);
	let sheetWaits = false;
	$effect(() => sounds.hear(screen));
	$effect(() => {
		const timer = window.setInterval(() => sounds.tick(screen, sheetWaits), 250);
		return () => window.clearInterval(timer);
	});

	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (id) => window.clearTimeout(id),
	};

	// A bar a phase puts at the frame's foot, as STOP!'s.
	let foot = $state.raw<Snippet>();

	// Ready, in the review of a category and the round's result, for one at the table: neither one who
	// watches nor someone in the audience says it. At the frame's foot, in reach however long what's
	// over it, where the game's place is tall enough for an answer's card over it, or a phone's turned
	// sideways, whose answers go two by two; under the phase otherwise, as on a phone
	// zoomed in, so that the card still scrolls whole into sight.
	const readies = $derived(
		!screen.watching &&
			!screen.inAudience &&
			((game?.phase === 'review' && stepOf(game.view) !== null) || game?.phase === 'round_result'),
	);
	let width = $state<number>();
	let height = $state<number>();
	const footed = $derived(
		readies && (height === undefined || height >= READY_FOOT_FROM || lowAndWide({ width, height })),
	);

	// The audience's sheet, kept on the device for its round, and gone as its writing ends.
	const kept = keptSheets(given.memory);
	const phase = $derived(game?.phase);
	$effect(() => {
		if (phase !== undefined && phase !== 'writing' && phase !== 'closing') kept.forget();
	});

	// While the players write their answers, the phone's keyboard lifts the bar at the frame's foot
	// and the focused field shows in what it leaves. The players' categories follow it on their own.
	const writing = $derived(game?.phase === 'writing' || game?.phase === 'closing');
	const followSheet = (node: HTMLElement): (() => void) => followKeyboard(node, { focused: true });

	const play: Play = {
		t,
		kit,
		clock: given.clock,
		timers,
		get you() {
			return screen.you;
		},
		seatOf: (id) => screen.seats.get(id),
		...namesOf(kit, () => screen),
		points: (count) => t('points', { count }),
		send(kind, action, options) {
			if (!screen.live) return;
			sounds.asked(kind);
			void asks.send(kind, action, screen.step, options);
		},
		act: (action) => given.act(action),
		claimBack: (onBack, claim) => given.claimBack(onBack, claim),
		claimHeight: () => given.claimHeight(),
		pinFoot(bar) {
			foot = bar;
			return () => {
				if (foot === bar) foot = undefined;
			};
		},
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// While the round's moment plays over the screen, its result holds the ranking back, so that it
	// moves into place as the moment gives the screen back. Asked before the screen draws the result,
	// so that the ranking never shows first.
	let held = $state(false);
	const moments = followMoments(
		roundMomentBetween,
		given.strip,
		(moment) => momentWords(t, play.nameOf, moment),
		(on) => (held = on),
	);
	$effect.pre(() => moments(game, screen.deadline));

	// The round's watermelon, on whoever called STOP! too soon, once the moment gives the screen back,
	// so that the strip shows them, over by the result's end.
	const watermelon = followWatermelon(given.strip);
	$effect(() => watermelon(game, screen.deadline, held));

	// The table's row over the phase, with the points from before the round while its moment plays.
	const atTable = $derived(
		game &&
			tableIn(game, {
				seatOf: play.seatOf,
				you: screen.you,
				writes: !screen.watching && !screen.inAudience,
				asRound,
				held,
			}),
	);

	// The game's line as it starts, where the room said it started while the player was in it: it
	// shows once, for its few seconds, and the game stays mounted for the rest of it.
	const startLine = $derived(room.current.started);

	// A layer of the game's own over its screen: the rules, the end of the game asked, or everyone's
	// points.
	let layer = $state<'rules' | 'end' | 'scores' | null>(null);
	const close = (): void => {
		layer = null;
	};

	// The player's total, as the server counts it: one who watches has none, and in the audience the
	// seat's shows once it has scored, in a round it sits out too. While the round's moment plays, the
	// total from before it, so that it counts up as the screen comes back.
	const total = $derived.by(() => {
		if (game === null) return null;
		const now = game.view.scores[screen.you] ?? 0;
		const gained =
			game.phase === 'round_result' && held ? (gainedOf(game.view.result, screen.you) ?? 0) : 0;
		return chipTotalOf(screen, now - gained);
	});

	const sheet = $derived(game === null ? [] : sheetOf(standingsIn(game.view, RANKING), play));

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet note()}
	<ActionNote
		{kit}
		note={asked.current.note}
		step={screen.step}
		say={(refusal) => sayRefusal(t, kit, refusal)}
		onretry={asks.retry}
	/>
{/snippet}

{#snippet readyBar()}
	{#if game?.phase === 'review'}
		{@const view = game.view}
		<ReadyBar
			{view}
			{play}
			live={screen.live}
			sending={waiting('ready')}
			onready={() => play.send('ready', tuttiFruttiReviewReady(view.round, view.reviewIndex))}
			{note}
		/>
	{:else if game?.phase === 'round_result'}
		{@const view = game.view}
		<ReadyBar
			{view}
			{play}
			live={screen.live}
			sending={waiting('ready')}
			onready={() => play.send('ready', tuttiFruttiResultReady(view.round))}
			{note}
		/>
	{/if}
{/snippet}

{#snippet table()}
	{#if atTable}
		<PhaseTable shown={atTable} {play} />
	{/if}
{/snippet}

{#snippet readyFoot()}
	<div class="foot">{@render readyBar()}</div>
{/snippet}

<div
	class="tutti-frutti"
	out:fade={{ duration: exit() }}
	{@attach writing ? followSheet : undefined}
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	<Frame
		{kit}
		live={screen.live}
		crowd={screen.crowd}
		share={given.share}
		again={given.again}
		family={given.family}
		enter={game ? enterOf(game) : ''}
		startLine={startLine ? t('startLine') : null}
		covered={layer !== null}
		{...foot ? { foot } : footed ? { foot: readyFoot } : {}}
	>
		{#snippet header()}
			<Header
				{kit}
				title={heading ? t(heading.title) : ''}
				aside={heading?.round ? t('round', heading.round) : ''}
				deadline={heading?.deadline ?? null}
				urgentUnder={heading?.urgentUnder ?? TICK_UNDER_SECONDS}
				clock={play.clock}
				{asRound}
			>
				{#snippet score()}
					<!-- The round's letter at the start of the row, before the points; on a computer, big
					     beside the round's phase instead (`BesideLetter`). -->
					<span class="score">
						{#if heading?.letter}
							<span class="letter">
								<LetterBox
									letter={heading.letter}
									label="{t('writing.letterIs')} {heading.letter}"
								/>
							</span>
						{/if}
						{#if game && !asRound}
							<ScoreChip
								{kit}
								{total}
								points={play.points}
								expanded={layer === 'scores'}
								onopen={() => (layer = 'scores')}
							/>
						{/if}
					</span>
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
		{/snippet}

		{#snippet layers()}
			{#if layer === 'rules'}
				<RulesDialog
					{kit}
					rules={[t('rule1'), t('rule2'), t('rule3')]}
					claimBack={play.claimBack}
					onclose={close}
				/>
			{:else if layer === 'end'}
				<EndGameDialog
					{kit}
					disabled={!screen.live}
					claimBack={play.claimBack}
					onclose={close}
					onend={() => play.send('end', endGame())}
				/>
			{:else if layer === 'scores'}
				<ScoreSheet
					{kit}
					rows={sheet}
					points={play.points}
					claimBack={play.claimBack}
					onclose={close}
				/>
			{/if}
		{/snippet}

		{#if game === null}
			<p class="unknown">{t('unknown')}</p>
		{:else if game.phase === 'category_write'}
			<CategoryWrite
				view={game.view}
				{screen}
				{play}
				sending={waiting('category')}
				said={asked.current.note}
				{note}
				{table}
			/>
		{:else if game.phase === 'category_draw'}
			<CategoryDraw view={game.view} {screen} {play} onstep={sounds.step} {table} />
		{:else if game.phase === 'writing' || game.phase === 'closing'}
			<Writing
				view={game.view}
				closing={game.phase === 'closing'}
				{screen}
				{play}
				{kept}
				sending={waiting('basta')}
				{note}
				{table}
				onwaiting={(waits) => (sheetWaits = waits)}
			/>
		{:else if game.phase === 'review'}
			<Review view={game.view} {screen} {play} objecting={waiting('objection')} {table} />
		{:else if game.phase === 'round_result'}
			<RoundResult view={game.view} {screen} {play} board={!held} {table} />
		{:else}
			<GameOver view={game.view} {screen} {play} sending={waiting('finish')} />
		{/if}
		<!-- Ready under the phase where it isn't at the foot, with what the room said over it. The
		     phases with a field or a bar say it there. -->
		{#if readies && !footed}
			<div class="ready">{@render readyBar()}</div>
		{:else if game?.phase !== 'category_write' && game?.phase !== 'writing' && game?.phase !== 'closing' && !readies}
			{@render note()}
		{/if}
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.tutti-frutti {
		height: 100%;
	}

	.unknown {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		text-align: center;
	}

	.score {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.letter {
		display: contents;
	}

	:global(html[data-layout='computer']) .letter {
		display: none;
	}

	/* Ready at the frame's foot, as STOP!'s bar, or under the phase: on a computer, as far from the
	   sides and the foot as the frame keeps the rest there. */
	.foot {
		padding: var(--ui-space-2) var(--ui-space-4) var(--ui-space-3);
	}

	:global(html[data-layout='computer']) .foot {
		padding: var(--ui-space-2) var(--ui-space-7) var(--ui-space-6);
	}

	.ready {
		margin-top: var(--ui-space-4);
	}

	/* On a phone turned sideways, whose height is short, less room around it. */
	:global(html[data-sideways]) .foot {
		padding: var(--ui-space-1) var(--ui-space-2) var(--ui-space-2);
	}
</style>
