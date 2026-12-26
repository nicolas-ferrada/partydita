<script lang="ts">
	// The Impostor's screen, as the production client's: in its frame, under a header with the
	// phase's title, the round, its category, the player's points, the timer and the rules, the phase
	// the room is in, drawn from its public view and the player's own private one alone, coming in as
	// it changes. The host ends the game from the header, asked first. While the room opens again, a
	// banner says so and nothing goes out. A game that started while the player was in the room shows
	// its line over its first phase. The strip over it points, marks whose turn it is and reacts as
	// the game goes, and as a round's result comes, its moment moves in on the impostor, which the
	// ranking waits for. Its sounds play as the room's news comes, the verdict's as it shows. In
	// streamer mode, the player's card shows only in the secret card, where they put it. Someone in
	// the audience finds their vote again after a reload, until the ballot closes.
	import {
		ActionNote,
		categoryIcon,
		chipTotalOf,
		EndGameButton,
		EndGameDialog,
		followMoments,
		FORGETFUL,
		Frame,
		Header,
		IconButton,
		ICONS,
		keptVote,
		namesOf,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		SecretCard,
		sheetOf,
		standingsIn,
		type GameContext,
		type Timers,
	} from '@partydita/game-kit';
	import { endGame } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { createImpostorAsks, type AskKind } from './asks';
	import { audienceBallotOf } from './ballot';
	import { cueStrip } from './cues';
	import { needsHeight } from './height';
	import { outcomeText, roundMomentBetween } from './moment';
	import SecretFace from './parts/SecretFace.svelte';
	import ClueFoot from './phases/ClueFoot.svelte';
	import Clues from './phases/Clues.svelte';
	import Discussion from './phases/Discussion.svelte';
	import Guess from './phases/Guess.svelte';
	import Podium from './phases/Podium.svelte';
	import ReadyFoot from './phases/ReadyFoot.svelte';
	import RoleReveal from './phases/RoleReveal.svelte';
	import RoundResult from './phases/RoundResult.svelte';
	import Vote from './phases/Vote.svelte';
	import VoteResult from './phases/VoteResult.svelte';
	import type { Play } from './play';
	import { RANKING } from './ranked';
	import { sayRefusal } from './refusals';
	import { screenOf } from './screen';
	import { secretOf } from './secret';
	import { impostorSounds } from './sounds';
	import type { en } from './texts/en';
	import { sawResultCome, verdictAt, type Seen } from './verdict';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const asks = createImpostorAsks(given.act);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
	const secret = $derived(secretOf(screen));

	// On a phone, the strip is its band from the first clue to the vote's close.
	const tall = $derived(needsHeight(game));
	$effect(() => (tall ? given.claimHeight() : undefined));

	const cue = cueStrip(given.strip);
	$effect(() => cue(game));

	// As the room's news comes, and the countdown's last seconds a few times a second.
	const sounds = impostorSounds(given.sound, given.clock);
	$effect(() => sounds.hear(screen));
	$effect(() => {
		const timer = window.setInterval(() => sounds.tick(screen), 250);
		return () => window.clearInterval(timer);
	});

	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (id) => window.clearTimeout(id),
	};

	// The vote someone in the audience sent on the ballot on screen, which the device keeps so that a
	// reload finds it, and forgets as the screen moves on from the ballot, as to its result.
	const kept = keptVote(given.kitMemory ?? FORGETFUL);
	$effect(() => kept.follow(audienceBallotOf(screen)));

	const play: Play = {
		t,
		kit,
		clock: given.clock,
		timers,
		get you() {
			return screen.you;
		},
		get inAudience() {
			return screen.inAudience;
		},
		get seats() {
			return room.current.seats;
		},
		seatOf: (id) => screen.seats.get(id),
		...namesOf(kit, () => screen),
		send(kind, action) {
			if (screen.live) void asks.send(kind, action, screen.step);
		},
		act: (action, options) => given.act(action, options),
		claimBack: (onBack, claim) => given.claimBack(onBack, claim),
		sound: sounds,
		memory: given.memory,
		kept,
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// While the round's moment plays over the screen, its result holds the ranking back, so that it
	// moves into place as the moment gives the screen back. Asked before the screen draws the result,
	// so that the ranking never shows first.
	let held = $state(false);
	const moments = followMoments(
		roundMomentBetween,
		given.strip,
		({ focus, outcome, guess }) => ({
			title: t('round.impostorWas', { name: play.nameOf(focus) }),
			detail: outcomeText(t, guess === undefined ? { outcome } : { outcome, guess }),
		}),
		(on) => (held = on),
	);
	$effect.pre(() => moments(game, screen.deadline));

	// When the vote's verdict shows: after its suspense, where this screen saw the result come.
	let seen: Seen | null = null;
	let revealAt = $state<number | null>(null);
	$effect.pre(() => {
		const now: Seen = {
			phase: game?.phase ?? null,
			round: game?.view.round ?? null,
			runoff: game?.view.runoff ?? false,
			live: screen.live,
		};
		if (game?.phase === 'vote_result' && sawResultCome(seen, now)) {
			revealAt = verdictAt({
				seenAt: given.clock.now(),
				deadline: screen.deadline,
				timeScale: game.view.options.timeScale,
			});
		} else if (game?.phase !== 'vote_result') {
			revealAt = null;
		}
		seen = now;
	});

	// The game's line as it starts, where the room said it started while the player was in it: it
	// shows once, for its few seconds, and the game stays mounted for the rest of it.
	const startLine = $derived(room.current.started);

	// As a round of a match, whose banner over it says which round and holds the match's points, the
	// header shows neither the round's number nor the points.
	const asRound = $derived(room.current.asRound ?? false);

	// A layer of the game's own over its screen: the rules, the end of the game asked, or everyone's
	// points.
	let layer = $state<'rules' | 'end' | 'scores' | null>(null);
	const close = (): void => {
		layer = null;
	};

	const title = $derived.by(() => {
		if (game === null) return '';
		if (game.phase === 'vote' && game.view.runoff) return t('phase.runoff');
		return t(`phase.${game.phase}`);
	});

	// The player's total, as the server counts it: one who watches has none, and in the audience the
	// seat's shows once it has scored. While the round's moment plays, the total from before it, so
	// that it counts up as the screen comes back.
	const total = $derived.by(() => {
		if (game === null) return null;
		const now = game.view.scores[screen.you] ?? 0;
		const gained =
			game.phase === 'round_result' && held ? (game.view.result.points[screen.you] ?? 0) : 0;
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

<!-- What closes the clues and the discussion, fixed under what scrolls. -->
<!-- What the clues and the discussion ask for: fixed at the frame's foot; or, while the secret card
     shows, which sits over that foot, after the phase, which scrolls it clear of the card. -->
{#snippet foot()}
	{#if game?.phase === 'clues'}
		<ClueFoot
			view={game.view}
			{screen}
			{play}
			sending={waiting('clue')}
			said={asked.current.note}
			{note}
		/>
	{:else if game?.phase === 'discussion'}
		<ReadyFoot view={game.view} {screen} {play} waiting={waiting('ready')} {note} />
	{/if}
{/snippet}

{#snippet within()}
	{#if secret}
		<div class="within">{@render foot()}</div>
	{/if}
{/snippet}

{#snippet secretCard()}
	{#if secret}
		<SecretCard {kit} memory={given.kitMemory}>
			<SecretFace card={secret.card} {play} />
		</SecretCard>
	{/if}
{/snippet}

<div class="impostor" out:fade={{ duration: exit() }}>
	<Frame
		{kit}
		live={screen.live}
		crowd={screen.crowd}
		share={given.share}
		again={given.again}
		family={given.family}
		enter={game ? `${game.phase}:${game.view.round}:${game.view.runoff}` : ''}
		startLine={startLine ? t('startLine') : null}
		covered={layer !== null}
		foot={!secret && (game?.phase === 'clues' || game?.phase === 'discussion') ? foot : undefined}
		secret={secret ? secretCard : undefined}
	>
		{#snippet header()}
			<Header
				{kit}
				{title}
				aside={game && !asRound
					? t('round', { round: game.view.round, total: game.view.totalRounds })
					: ''}
				category={game && game.view.category.id !== ''
					? { icon: categoryIcon(game.view.category.id), name: game.view.category.name }
					: undefined}
				deadline={screen.deadline}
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
		{:else if game.phase === 'role_reveal'}
			<RoleReveal view={game.view} {screen} {play} waiting={waiting('ack')} />
			{@render note()}
		{:else if game.phase === 'clues'}
			<Clues view={game.view} {screen} {play} {asRound} />
			{@render within()}
		{:else if game.phase === 'discussion'}
			<Discussion view={game.view} {screen} {play} marking={waiting('mark')} />
			{@render within()}
		{:else if game.phase === 'vote'}
			<Vote
				view={game.view}
				{screen}
				{play}
				said={asked.current.note}
				heard={room.current.private}
				{note}
			/>
		{:else if game.phase === 'vote_result'}
			<VoteResult view={game.view} {play} {revealAt} onreveal={() => sounds.verdict(screen)} />
			{@render note()}
		{:else if game.phase === 'impostor_guess'}
			<Guess
				view={game.view}
				{screen}
				{play}
				sending={waiting('guess')}
				said={asked.current.note}
				heard={room.current.private}
				{note}
			/>
		{:else if game.phase === 'round_result'}
			<RoundResult
				view={game.view}
				{screen}
				{play}
				board={!held}
				{asRound}
				sending={waiting('next')}
				{note}
			/>
		{:else}
			<Podium view={game.view} {screen} {play} sending={waiting('finish')} {note} />
		{/if}
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.impostor {
		height: 100%;
	}

	.unknown {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		font: var(--ui-text-body);
		text-align: center;
	}

	/* After the phase rather than at the frame's foot, on the background, as wide as the phase. */
	.within > :global(.foot) {
		padding-inline: 0;
		border-top: 0;
		background: none;
		box-shadow: none;
	}
</style>
