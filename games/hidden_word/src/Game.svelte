<script lang="ts">
	// Hidden Word's screen, as the production client's: in its frame, under a header with whose turn
	// it is, their portrait beside it, or "Your turn!" popping in pink on the player's own, or the
	// phase's title, the word's number, the player's points, the timer and the rules, and during the
	// turns, who plays when, the phase the room is in, drawn from its public view alone, coming in as
	// the phase or the word changes. The word's category, its only clue, stands big over its board in
	// the phase. As the turn becomes the player's, a call says so over who plays when, or over the
	// header where that's left out, as the turn's sound plays. The host ends the game from the
	// header, asked first. While the room opens again, a
	// banner says so and nothing goes out. A game that started while the player
	// was in the room shows its line over its first phase. During the turns, the keys stay at the
	// foot, on a computer too, where the turn sits in the middle of what they leave, or beside the
	// rest on a low place much wider than tall, a short place leaves the turn
	// order out, and the game asks for the screen's height on the player's own turn, and on every
	// turn where its place is short. A refusal shakes as it says why. The strip over it marks whose
	// turn it is and reacts as the word goes, and as a word's result comes, its moment moves in on
	// whoever got it, or whose mistake popped the balloon, which the ranking waits for. Its sounds
	// play as the room's news comes. Someone in the room's audience plays its seat's turns as their
	// own, each letter they press a vote, which shows as theirs until the turn moves on.
	import {
		ActionNote,
		chipTotalOf,
		createAsks,
		EndGameButton,
		EndGameDialog,
		Face,
		followMoments,
		Frame,
		Header,
		IconButton,
		ICONS,
		lessMotion,
		namesOf,
		Pop,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		sheetOf,
		Shake,
		shownChoice,
		standingsIn,
		type ChoiceTap,
		type GameContext,
	} from '@partydita/game-kit';
	import { endGame } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import type { AskKind } from './asks';
	import { audienceLetterKey } from './audienceLetter';
	import { tilesOf } from './board';
	import { cueStrip } from './cues';
	import { nextAsk, NOT_ASKING } from './heightAsk';
	import { layoutOf } from './layout';
	import { momentWords, wordMomentBetween } from './moment';
	import Keys from './parts/Keys.svelte';
	import TurnCall from './parts/TurnCall.svelte';
	import TurnOrder from './parts/TurnOrder.svelte';
	import Podium from './phases/Podium.svelte';
	import ReadyFoot from './phases/ReadyFoot.svelte';
	import Turn from './phases/Turn.svelte';
	import WordResult from './phases/WordResult.svelte';
	import type { Play } from './play';
	import { QUIET_CODES, refusalOf, sayRefusal, type Refusal } from './refusals';
	import { createRisking } from './risking.svelte';
	import { screenOf } from './screen';
	import { hiddenWordSounds } from './sounds';
	import { followCalls, type Called } from './turnCall';
	import type { en } from './texts/en';
	import { turnOrderOf } from './turnOrder';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const asks = createAsks<AskKind, Refusal>(given.act, refusalOf, { quiet: QUIET_CODES });
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
	const order = $derived(turnOrderOf(game));

	const cue = cueStrip(given.strip);
	$effect(() => cue(game));

	// The call that the turn has become the player's, once a turn, as the room's news brings it, or as
	// the room says the game started here: told before the screen draws the turn, so that it shows as
	// the turn does.
	const calls = followCalls();
	let called = $state.raw<Called | null>(null);
	$effect.pre(() => {
		called = calls(screen, room.current.started);
	});

	// As the room's news comes, the call included, and the turn's last seconds a few times a second.
	const sounds = hiddenWordSounds(given.sound, given.clock);
	$effect(() => sounds.hear(screen, called));
	$effect(() => {
		const timer = window.setInterval(() => sounds.tick(screen), 250);
		return () => window.clearInterval(timer);
	});

	const play: Play = {
		t,
		kit,
		clock: given.clock,
		get you() {
			return screen.you;
		},
		seatOf: (id) => screen.seats.get(id),
		...namesOf(kit, () => screen),
		send(kind, action) {
			if (screen.live) void asks.send(kind, action, screen.step);
		},
		claimBack: (onBack) => given.claimBack(onBack),
		sound: sounds,
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// While a word's moment plays over the screen, its result holds the ranking back, so that it
	// moves into place as the moment gives the screen back. Asked before the screen draws the result,
	// so that the ranking never shows first. The player's points aren't held: they came with each
	// move, before the word ended.
	let held = $state(false);
	const moments = followMoments(
		wordMomentBetween,
		given.strip,
		(moment) => momentWords(t, play.nameOf, moment),
		(on) => (held = on),
	);
	$effect.pre(() => moments(game, screen.deadline));

	// The refusal the screen says on its step, which shakes as it shows, scrolled into sight where the
	// phase is taller than the place, as a word of two lines on a short one.
	const refused = $derived.by(() => {
		const note = asked.current.note;
		return note?.kind === 'refused' && note.step === screen.step ? note : null;
	});
	const inSight = (said: HTMLElement): void => {
		if (refused)
			said.scrollIntoView({ block: 'nearest', behavior: lessMotion() ? 'auto' : 'smooth' });
	};

	// The game's line as it starts, where the room said it started while the player was in it: it
	// shows once, for its few seconds, and the game stays mounted for the rest of it.
	const startLine = $derived(room.current.started);

	// As a round of a match, whose banner over it says which round and holds the match's points, the
	// header shows neither the word's number nor the points.
	const asRound = $derived(room.current.asRound ?? false);

	// A layer of the game's own over its screen: the rules, the end of the game asked, or everyone's
	// points.
	let layer = $state<'rules' | 'end' | 'scores' | null>(null);
	const close = (): void => {
		layer = null;
	};

	/** It's the player's own turn, and they play this word: in the audience, its seat's. */
	const yours = $derived(
		game?.phase === 'turn' && game.view.turnOf === screen.you && !screen.watching,
	);

	// The word the player risks on their turn: never the audience, which only asks for letters.
	const risking = createRisking(() =>
		yours && !screen.inAudience && game?.phase === 'turn' ? game.view : null,
	);

	// In the audience, the letter the player voted for on the seat's turn: shown as they press it,
	// and kept once the room took it, which says nothing more of it, until the turn moves on. Raw,
	// so that it's only ever replaced whole.
	let tapped = $state.raw<ChoiceTap<string> | null>(null);
	const voted = $derived(
		game?.phase === 'turn' && screen.inAudience
			? shownChoice(tapped, {
					question: game.view.turn,
					heard: null,
					failed: asked.current.note?.ask === 'letter',
					server: null,
					audience: true,
				})
			: null,
	);
	/** A letter the player asked for, as it goes: in the audience, their vote. */
	const pressed = (letter: string): void => {
		if (game?.phase === 'turn' && screen.inAudience)
			tapped = { choice: letter, question: game.view.turn, heard: null };
	};

	// The key of the audience's vote under the letter its seat just asked for, for everyone.
	const voteKey = $derived(game?.phase === 'turn' ? audienceLetterKey(game.view) : null);

	// The game's own place, as the page lays it out, which the turn's layout follows.
	let width = $state<number>();
	let height = $state<number>();
	const layout = $derived(layoutOf({ width, height }, game?.phase === 'turn'));

	// Who plays when shows under the header, which a short place leaves out.
	const ordered = $derived(order !== null && !layout.short);

	// The screen's height, which the keys need on the player's turn, as the production client had it,
	// and every turn needs on a place short without the band: asked as the place's measures say,
	// which the band itself can't turn back.
	let ask = NOT_ASKING;
	let letGo: (() => void) | undefined;
	$effect(() => {
		ask = nextAsk(ask, { turn: game?.phase === 'turn', mine: yours, height });
		if (ask.asking && letGo === undefined) letGo = given.claimHeight();
		if (!ask.asking && letGo !== undefined) {
			letGo();
			letGo = undefined;
		}
	});
	$effect(() => () => letGo?.());

	// The player's total, as the server counts it, which grows with each of their moves: one who
	// watches has none, and in the audience the seat's shows once it has scored.
	const total = $derived(
		game === null ? null : chipTotalOf(screen, game.view.scores[screen.you] ?? 0),
	);

	const points = (count: number): string => t('points', { count });

	const sheet = $derived(game === null ? [] : sheetOf(standingsIn(game.view), play));

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet whose()}
	{#if game?.phase === 'turn'}
		{@const id = game.view.turnOf}
		<span class="whose">
			<Face seat={play.seatOf(id)} {id} size={26} />
			{#if yours}
				<Pop trigger={game.view.turn} to={1.2} inline>
					<span class="chip">{t('phase.yourTurn')}</span>
				</Pop>
			{:else}
				<span class="who">{t('phase.turnOf', { name: play.nameOf(id) })}</span>
			{/if}
		</span>
	{/if}
{/snippet}

{#snippet foot()}
	{#if game?.phase === 'turn'}
		<Keys
			view={game.view}
			{play}
			{risking}
			mine={yours}
			audience={screen.inAudience}
			plays={!screen.watching && !screen.inAudience}
			live={screen.live}
			sending={waiting('letter') || waiting('guess')}
			short={layout.short}
			onletter={pressed}
		/>
	{:else if game?.phase === 'word_result'}
		<ReadyFoot view={game.view} {screen} {play} sending={waiting('ready')} />
	{/if}
{/snippet}

<div
	class="hidden-word"
	out:fade={{ duration: exit() }}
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
		enter={game ? `${game.phase}:${game.view.round}` : ''}
		startLine={startLine ? t('startLine') : null}
		covered={layer !== null}
		foot={game?.phase === 'turn' ||
		(game?.phase === 'word_result' && !screen.watching && !screen.inAudience)
			? foot
			: undefined}
		pinned={game?.phase === 'turn'}
		side={layout.side}
		short={layout.short}
	>
		{#snippet header()}
			<!-- The call that the turn is the player's is laid over who plays when, or where that's
			     left out, over the header: out of the phase, which scrolls, so that it never covers the
			     word, its clue, its mistakes or its keys. One call in one place either way, so that it
			     doesn't start over as a place's height leaves the turn order out or brings it back. -->
			<div class="headed">
				<Header
					{kit}
					title={game === null ? '' : game.phase === 'turn' ? whose : t(`phase.${game.phase}`)}
					aside={game && game.view.round > 0 && !asRound
						? t('wordOf', { round: game.view.round, total: game.view.totalRounds })
						: ''}
					deadline={screen.deadline}
					clock={play.clock}
					{asRound}
				>
					{#snippet score()}
						{#if game && !asRound}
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
				<div class={{ called: true, ordered }}>
					{#if ordered && order}
						<TurnOrder {order} {play} />
					{/if}
					<TurnCall turn={called?.turn ?? null} words={called ? t(`call.${called.call}`) : null} />
				</div>
			</div>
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
				<ScoreSheet {kit} rows={sheet} {points} claimBack={play.claimBack} onclose={close} />
			{/if}
		{/snippet}

		{#if game === null}
			<p class="unknown">{t('unknown')}</p>
		{:else if game.phase === 'turn'}
			<Turn
				view={game.view}
				{play}
				watching={screen.watching}
				{asRound}
				mine={yours}
				audience={screen.inAudience}
				{voted}
				{voteKey}
				{risking}
				short={layout.short}
			/>
		{:else if game.phase === 'word_result'}
			<WordResult view={game.view} {play} short={layout.short} ranking={!held} />
		{:else}
			<Podium view={game.view} {screen} {play} sending={waiting('finish')} />
		{/if}
		<Shake trigger={refused}>
			<div class="said" {@attach inSight}>
				<ActionNote
					{kit}
					note={asked.current.note}
					step={screen.step}
					say={(refusal) => sayRefusal(t, kit, refusal, game ? tilesOf(game.view.board) : 0)}
					onretry={asks.retry}
					centered
				/>
			</div>
		</Shake>
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.hidden-word {
		height: 100%;
	}

	/* What the call is laid over: who plays when, or where that's left out, the whole header. */
	.headed,
	.called.ordered {
		position: relative;
	}

	/* Whose turn it is, after their portrait: their name on one line, or the player's own chip. */
	.whose {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
		min-width: 0;
	}

	.who {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* In the pink game-kit marks whose turn it is with, filled, with ink words. */
	.chip {
		display: inline-block;
		padding: 0 var(--ui-space-3);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		color: var(--ui-ink);
	}

	.unknown {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		text-align: center;
	}
</style>
