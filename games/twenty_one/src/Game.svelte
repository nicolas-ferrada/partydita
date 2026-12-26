<script lang="ts">
	// 21's screen, as the production client's: in its frame, under a header with the hand's number, or
	// that the game is over, the player's points as its duel words them, which open everyone's, the
	// timer and the rules, the phase the room is in, drawn from its public view, coming in again as
	// each hand is dealt and on the podium, never at a hand's result. The timer counts the hand down
	// to its own clock while it's played, and the result and the podium to the phase's deadline,
	// urgent in its last seconds in every phase. The host ends the game from the header, asked first.
	// While the room opens again, a banner says so and nothing goes out. A game that started while the
	// player was in the room shows its line over its first phase. A refusal says why under the phase.
	// The game asks for the screen's height from the first hand to the podium. It keeps, from one
	// snapshot to the next, which hand this screen saw dealt, whose cards fly in, what of the player's
	// own hand is news, and where Hit or Stand had the focus, which the next hand gives back. Every
	// hand turns face up at its moment on the server's clock, and until then the points stand where
	// they were before it. The strip over it reacts, and throws a pie in the face of whoever went over,
	// as every hand turns, and reacts at the game's end, and its sounds play as the room's news comes
	// and as every hand turns. In streamer mode, the player's own hand shows only in the secret card,
	// where they put it, until every hand turned.
	import {
		ActionNote,
		chipTotalOf,
		EndGameButton,
		EndGameDialog,
		Frame,
		Header,
		IconButton,
		ICONS,
		namesOf,
		placeFocus,
		readAt,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		SecretCard,
		serverNow,
		sheetOf,
		TICK_UNDER_SECONDS,
		type GameContext,
		type Timers,
	} from '@partydita/game-kit';
	import { endGame } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { askTwentyOne, type AskKind } from './asks';
	import { cheerAfter, heldOf, type Cheer, type Held } from './cheer';
	import { cueStrip } from './cues';
	import { sawDealt, seenOf, startedHere, type Seen } from './deal';
	import { countdownOf, enterOf, needsHeight, titleOf } from './header';
	import SecretHand from './parts/SecretHand.svelte';
	import GameOver from './phases/GameOver.svelte';
	import Hand from './phases/Hand.svelte';
	import type { Play } from './play';
	import { pointsShown, standingsShown } from './points';
	import { sayRefusal } from './refusals';
	import { screenOf } from './screen';
	import { secretOf } from './secret';
	import { heardOf, twentyOneSounds } from './sounds';
	import type { en } from './texts/en';
	import { followTurn, turnAwaited } from './turn';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const asks = askTwentyOne(given.act);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
	const countdown = $derived(game && countdownOf(game, screen.deadline));

	// On a phone, the hand's actions show under the strip only as its band: one ask from the first
	// hand to the podium, through every hand and its result.
	const tall = $derived(needsHeight(game));
	$effect(() => (tall ? given.claimHeight() : undefined));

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
			if (!screen.live) return;
			void asks.send(kind, action, screen.step);
		},
		claimBack: (onBack) => given.claimBack(onBack),
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// The hand this screen saw dealt, whose cards fly in from the deck: told before the screen draws
	// it, so that its rows read it as they first show. A round of a match never says it started, and
	// deals where its hand is fresh on the server's clock.
	let seen: Seen | null = null;
	let dealtHand = $state<number | null>(null);
	$effect.pre(() => {
		const now = seenOf(screen, startedHere(room.current, game, given.clock.now()));
		if (sawDealt(seen, now)) dealtHand = now.hand;
		seen = now;
	});
	const dealing = $derived(
		game !== null && game.phase !== 'game_over' && dealtHand === game.view.hand,
	);

	// What of the player's own hand is news, as it comes: a 21 on the deal, on the server's clock
	// within its first seconds, or a 21 a hit made. None in streamer mode, where the hand is the
	// secret card's until every hand turned, and no longer news once it turned.
	let held: Held | null = null;
	let cheer = $state.raw<Cheer | null>(null);
	$effect.pre(() => {
		const now = screen.streamerMode ? null : heldOf(game, screen.own, screen.you);
		const before = held;
		held = now;
		cheer = untrack(() => cheerAfter(cheer, before, now, given.clock.now()));
	});

	// Where Hit or Stand had the focus, which the next hand's in its place takes back: each is marked
	// by its place.
	const actions = placeFocus('data-place');

	// The game's line as it starts, where the room said it started while the player was in it: it
	// shows once, for its few seconds, and the game stays mounted for the rest of it.
	const startLine = $derived(room.current.started);

	// As a round of a match, whose banner over it says which round and holds the match's points, the
	// header shows neither the hand's number nor the points.
	const asRound = $derived(room.current.asRound ?? false);

	// A layer of the game's own over its screen: the rules, the end of the game asked, or everyone's
	// points.
	let layer = $state<'rules' | 'end' | 'scores' | null>(null);
	const close = (): void => {
		layer = null;
	};

	// Every hand turns face up at its moment, on the server's clock: read a few times a second through
	// the hand's result, and again right at the moment, rather than at the next of those reads. Once
	// the hand turned here, it stays so, even as a new estimate moves the clock back.
	const time = serverNow(given.clock);
	let reads = $state(0);
	const readAgain = (): void => {
		reads += 1;
	};
	const turn = followTurn();
	const turned = $derived.by(() => {
		void reads;
		return turn.of(game, turnAwaited(game) === null ? null : time.now);
	});
	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (id) => window.clearTimeout(id),
	};
	$effect(() => {
		const at = turnAwaited(game);
		if (at === null || turned) return;
		return readAt(given.clock, at, readAgain, timers);
	});

	// The player's own hand, in streamer mode, which the secret card holds.
	const secret = $derived(secretOf(screen));

	// The strip reacts, and throws its pies, as every hand turns on this screen, and reacts at the
	// game's end.
	const cue = cueStrip(given.strip);
	$effect(() => cue({ game, turned }));

	// As the room's news comes and every hand turns, once what the screen cheers is told, and the
	// hand's last seconds a few times a second while it waits on the player.
	const sounds = twentyOneSounds(given.sound, given.clock);
	$effect(() => sounds.hear(heardOf(screen, turned, cheer)));
	$effect(() => {
		const timer = window.setInterval(() => sounds.tick(screen), 250);
		return () => window.clearInterval(timer);
	});

	// The points as the server counts them, but where they stood before the hand until it turned.
	const shown = $derived(game === null ? null : pointsShown(game, turned));

	// The player's total: one who watches has none, and in the audience the seat's shows once it has
	// scored, in a hand it sits out too.
	const total = $derived(
		shown === null ? null : chipTotalOf(screen, shown.scores[screen.you] ?? 0),
	);

	const sheet = $derived(shown === null ? [] : sheetOf(standingsShown(shown), play));

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet secretCard()}
	{#if secret}
		<SecretCard {kit} memory={given.kitMemory}>
			<SecretHand {play} {secret} />
		</SecretCard>
	{/if}
{/snippet}

<div
	class="twenty-one"
	out:fade={{ duration: exit() }}
	onfocusin={(event) => actions.moved(event.target)}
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
		secret={secret ? secretCard : undefined}
	>
		{#snippet header()}
			<Header
				{kit}
				title={game === null ? '' : titleOf(t, game, asRound)}
				deadline={countdown?.deadline ?? null}
				urgentUnder={countdown?.urgentUnder ?? TICK_UNDER_SECONDS}
				clock={play.clock}
				{asRound}
			>
				{#snippet score()}
					{#if game && !asRound}
						<ScoreChip
							{kit}
							{total}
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
				<ScoreSheet {kit} rows={sheet} claimBack={play.claimBack} onclose={close} />
			{/if}
		{/snippet}

		{#if game === null}
			<p class="unknown">{t('unknown')}</p>
		{:else if game.phase === 'game_over'}
			<GameOver view={game.view} {screen} {play} sending={waiting('finish')} />
		{:else}
			<Hand
				{play}
				{game}
				{screen}
				{dealing}
				{cheer}
				deciding={waiting('decide')}
				failed={asked.current.note?.ask === 'decide'}
				focus={actions}
				{turned}
			/>
		{/if}
		<ActionNote
			{kit}
			note={asked.current.note}
			step={screen.step}
			say={(refusal) => sayRefusal(t, kit, refusal)}
			onretry={asks.retry}
		/>
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.twenty-one {
		height: 100%;
	}

	.unknown {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		text-align: center;
	}
</style>
