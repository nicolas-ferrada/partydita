<script lang="ts">
	// Rate's screen, as the production client's: in its frame, under a header with the phase's title,
	// the round, the player's points, the timer and the rules, the phase the room is in, drawn from its
	// public view and the player's own private one alone, coming in as the phase, the round or the but
	// on screen changes. The host ends the game from the header, asked first. While the room opens
	// again, a banner says so and nothing goes out. A game that started while the player was in the
	// room shows its line over its first phase. What the room refused says why under the phase, or,
	// while the player writes, under the field, which takes it along over the phone's keyboard. From
	// the writing to each but's reveal, the screen needs its height. The strip over it stands out each
	// but's author as it's revealed and reacts as the game goes, and as a round's result comes, its
	// moment moves in on the clearest clue's author, which the ranking waits for, and once it gives
	// the screen back, tomatoes fly at the author of the but the table missed most. Its sounds play as
	// the room's news comes. In streamer mode, the player's number shows only in the secret card, where
	// they put it. On a computer, the table's row goes under the header while everyone writes, a but
	// is guessed and it's revealed, with who wrote theirs or guessed it, and everyone's points; a
	// phone keeps each phase's own count.
	import {
		ActionNote,
		chipTotalOf,
		EndGameButton,
		EndGameDialog,
		followMoments,
		Frame,
		Header,
		IconButton,
		ICONS,
		namesOf,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		SecretCard,
		sheetOf,
		standingsIn,
		TableRow,
		TICK_UNDER_SECONDS,
		type GameContext,
		type Timers,
	} from '@partydita/game-kit';
	import { endGame } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { createRateAsks, type AskKind } from './asks';
	import { cueStrip } from './cues';
	import { enterOf, headerOf } from './header';
	import { needsHeight } from './height';
	import { momentWords, roundMomentBetween } from './moment';
	import GameOver from './phases/GameOver.svelte';
	import Rating from './phases/Rating.svelte';
	import Reveal from './phases/Reveal.svelte';
	import ReadyFoot from './phases/ReadyFoot.svelte';
	import RoundResult from './phases/RoundResult.svelte';
	import Writing from './phases/Writing.svelte';
	import type { Play } from './play';
	import { sayRefusal } from './refusals';
	import { screenOf } from './screen';
	import { secretOf } from './secret';
	import { rateSounds } from './sounds';
	import { rowIn } from './table';
	import type { en } from './texts/en';
	import { followTomatoes } from './tomatoes';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const asks = createRateAsks(given.act);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
	const secret = $derived(secretOf(screen));
	// As a round of a match, whose banner over it says which round and holds the match's points, the
	// header shows neither the round's number nor the points.
	const asRound = $derived(room.current.asRound ?? false);
	const heading = $derived(game && headerOf(game, screen.deadline, asRound));

	const cue = cueStrip(given.strip);
	$effect(() => cue(game));

	// As the room's news comes, and the countdown's last seconds a few times a second.
	const sounds = rateSounds(given.sound, given.clock);
	$effect(() => sounds.hear(screen));
	$effect(() => {
		const timer = window.setInterval(() => sounds.tick(screen), 250);
		return () => window.clearInterval(timer);
	});

	// The field and the phone's keyboard, the numbers and the reveal's tiles need the screen's height,
	// asked once from the writing to the round's last reveal.
	const tall = $derived(needsHeight(game));
	$effect(() => (tall ? given.claimHeight() : undefined));

	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (id) => window.clearTimeout(id),
	};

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
		send(kind, action) {
			return screen.live ? asks.send(kind, action, screen.step) : Promise.resolve(null);
		},
		act: (action) => given.act(action, { atStep: screen.step }),
		claimBack: (onBack, claim) => given.claimBack(onBack, claim),
		sound: sounds,
		memory: given.memory,
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// The table's row in the phase on screen, where it has one.
	const row = $derived(game && rowIn(game, { seatOf: play.seatOf, you: screen.you }, t));

	// While the round's moment plays over the screen, its result holds the ranking back, so that it
	// moves into place as the moment gives the screen back. Asked before the screen draws the result,
	// so that the ranking never shows first. The player's points aren't held: they came with each
	// reveal, before the round's result.
	let held = $state(false);
	const moments = followMoments(
		roundMomentBetween,
		given.strip,
		(moment) => momentWords(t, play.nameOf, moment),
		(on) => (held = on),
	);
	$effect.pre(() => moments(game, screen.deadline));

	// The round's tomatoes, at the author of the but the table missed most, once the moment gives the
	// screen back, so that the strip shows them, over by the result's end.
	const tomatoes = followTomatoes(given.strip);
	$effect(() => tomatoes(game, screen.deadline, held));

	// The game's line as it starts, where the room said it started while the player was in it: it
	// shows once, for its few seconds, and the game stays mounted for the rest of it.
	const startLine = $derived(room.current.started);

	// A layer of the game's own over its screen: the rules, the end of the game asked, or everyone's
	// points.
	let layer = $state<'rules' | 'end' | 'scores' | null>(null);
	const close = (): void => {
		layer = null;
	};

	// The player's total, as the server counts it, which grows with each reveal: one who watches has
	// none, and in the audience the seat's shows once it has scored.
	const total = $derived(
		game === null ? null : chipTotalOf(screen, game.view.scores[screen.you] ?? 0),
	);

	const sheet = $derived(game === null ? [] : sheetOf(standingsIn(game.view), play));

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

{#snippet foot()}
	{#if game?.phase === 'round_result'}
		<ReadyFoot view={game.view} {screen} {play} sending={waiting('ready')} />
	{/if}
{/snippet}

{#snippet secretCard()}
	{#if secret}
		<SecretCard {kit} memory={given.kitMemory}>
			<span class="number">
				<span>{t('writing.number')}</span>
				<strong>{secret.number}</strong>
			</span>
		</SecretCard>
	{/if}
{/snippet}

<div class="rate" out:fade={{ duration: exit() }}>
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
		foot={game?.phase === 'round_result' && !screen.watching && !screen.inAudience
			? foot
			: undefined}
		secret={secret ? secretCard : undefined}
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
					{#if game && !asRound}
						<ScoreChip
							{kit}
							{total}
							points={play.points}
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
				<ScoreSheet
					{kit}
					rows={sheet}
					points={play.points}
					claimBack={play.claimBack}
					onclose={close}
				/>
			{/if}
		{/snippet}

		{#if row !== null}
			<div class="table">
				<TableRow
					{kit}
					chips={row.table.chips}
					words={row.words}
					points={play.points}
					marks={row.marks}
				/>
			</div>
		{/if}
		{#if game === null}
			<p class="unknown">{t('unknown')}</p>
		{:else if game.phase === 'writing'}
			<Writing
				view={game.view}
				{screen}
				{play}
				sending={waiting('write')}
				said={asked.current.note}
				{note}
			/>
		{:else if game.phase === 'rating'}
			<Rating
				view={game.view}
				{screen}
				{play}
				said={asked.current.note}
				heard={room.current.private}
			/>
		{:else if game.phase === 'reveal'}
			<Reveal view={game.view} {play} />
		{:else if game.phase === 'round_result'}
			<RoundResult view={game.view} {play} board={!held} />
		{:else}
			<GameOver view={game.view} {screen} {play} sending={waiting('finish')} />
		{/if}
		<!-- The writing says it where its field is. -->
		{#if game?.phase !== 'writing'}
			{@render note()}
		{/if}
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.rate {
		height: 100%;
	}

	.unknown {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		text-align: center;
	}

	/* The table's row, on a computer alone: a phone says each phase's count in its own line. */
	.table {
		display: none;
	}

	:global(html[data-layout='computer']) .table {
		display: block;
		margin-bottom: var(--ui-space-4);
	}

	/* In the secret card, as the writing's yellow box says it, big in the card's middle, each size a
	   share of the card's width. */
	.number {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: calc(var(--card) * 0.02) calc(var(--card) * 0.12);
		border-radius: var(--ui-radius-field);
		background: var(--ui-primary);
		color: var(--ui-ink);
		font-size: max(12px, calc(var(--card) * 0.075));
		font-weight: 700;
		line-height: 1.2;
	}

	.number strong {
		font-size: calc(var(--card) * 0.23);
		font-weight: 700;
		line-height: 1.05;
	}
</style>
