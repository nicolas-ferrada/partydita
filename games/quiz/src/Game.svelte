<script lang="ts">
	// Trivia's screen, as the production client's: in its frame, under a header with the question's
	// number, or that the game is over, the question's category on its own line under that row,
	// the player's points as the game words them, which open everyone's, the timer and the rules, the
	// phase the room is in, drawn from its public view, coming in as the phase or the question
	// changes. While the question is read alone, the timer counts to when its options open; once
	// they're open, to when answering closes, urgent in its last seconds; otherwise to the phase's
	// deadline. The host ends the game from the header, asked first. While the room opens again, a
	// banner says so and nothing goes out. A game that started while the player was in the room shows
	// its line over its first phase. A refusal says why under the phase. A revealed question's report
	// is thanked once the room takes it, and its reasons close as the next question comes. Someone in
	// the audience answers as the audience's seat, each answer a vote they may change, which the
	// screen keeps as theirs, since no view says it, and the device until the reveal. The game asks
	// for the screen's height from the first question to the podium. The strip over it is glad for
	// those who got a question right as it's revealed, a bolt striking those who got it wrong, and for
	// the game's winners, and its sounds play as the room's news comes.
	import {
		ActionNote,
		chipTotalOf,
		createAsks,
		EndGameButton,
		EndGameDialog,
		FORGETFUL,
		Frame,
		Header,
		IconButton,
		ICONS,
		keptVote,
		namesOf,
		readAt,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		serverNow,
		sheetOf,
		standingsIn,
		type GameContext,
		type Timers,
	} from '@partydita/game-kit';
	import { endGame } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { askOptionsOf, type AskKind } from './asks';
	import { categoryIcon } from './categories';
	import { cueStrip } from './cues';
	import { categoryOf, countdownOf, enterOf, isReading, titleOf } from './header';
	import { askHeight } from './heightAsk';
	import GameOver from './phases/GameOver.svelte';
	import Question from './phases/Question.svelte';
	import Reveal from './phases/Reveal.svelte';
	import type { Play } from './play';
	import { QUIET_CODES, refusalOf, sayRefusal, type Refusal } from './refusals';
	import { createReports, openOn, type Reporting } from './report';
	import { screenOf } from './screen';
	import { quizSounds } from './sounds';
	import type { en } from './texts/en';
	import { audienceQuestionOf, createVotes, keptVotesOn, votedOn } from './vote';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	// Every action goes through the reports, which hear the room take one, and the votes, which hear
	// what the room made of an answer from the audience, "Try again" included.
	const reports = createReports(given.act);
	const reported = fromStore(reports);
	// What someone in the audience voted, as the screen keeps it: the room keeps their last vote with
	// no view of it, so the question shows it and the reveal marks it, never the seat's. The device
	// keeps it too, which brings it back after a reload, until the question's reveal.
	const kept = keptVote(given.kitMemory ?? FORGETFUL);
	const votes = createVotes(
		reports.act,
		untrack(() => keptVotesOn(kept, screenOf(room.current))),
	);
	const voted = fromStore(votes);
	const asks = createAsks<AskKind, Refusal>(votes.act, refusalOf, { quiet: QUIET_CODES });
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);

	// The device keeps what shows as the audience's vote on the question, and forgets it as the
	// screen moves on from the question, as to its reveal.
	$effect(() => {
		const question = audienceQuestionOf(screen);
		kept.follow(question);
		if (question !== null && game?.phase === 'question') {
			kept.keep(question, votedOn(voted.current, game.view.index));
		}
	});

	const cue = cueStrip(given.strip);
	$effect(() => cue(game));

	// As the room's news comes, and answering's last seconds a few times a second, while the question
	// still waits on the player's pick, as the question tells.
	const sounds = quizSounds(given.sound, given.clock);
	let answering = false;
	$effect(() => sounds.hear(screen, voted.current));
	$effect(() => {
		const timer = window.setInterval(() => sounds.tick(screen, answering), 250);
		return () => window.clearInterval(timer);
	});

	// The screen's height, which on a phone shrinks the strip to its band: one ask from the first
	// question to the podium.
	const height = askHeight(() => given.claimHeight());
	$effect(() => height.follow(game));
	$effect(() => () => height.letGo());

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
			sounds.asked(kind);
			void asks.send(kind, action, screen.step, askOptionsOf(kind));
		},
		vote(sent, action) {
			if (!screen.live) return;
			sounds.asked('answer');
			votes.cast(action, sent);
			void asks.send('answer', action, screen.step, askOptionsOf('answer'));
		},
		votedOn: (index) => votedOn(voted.current, index),
		claimBack: (onBack) => given.claimBack(onBack),
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// A revealed question's report, on the screen it's on: its reasons close as the next one comes.
	const reporting: Reporting = {
		get open() {
			return game === null ? null : openOn(reported.current, enterOf(game));
		},
		get taken() {
			return reported.current.taken;
		},
		get busy() {
			return !screen.live || waiting('report');
		},
		press(index) {
			if (game !== null) reports.press(enterOf(game), index);
		},
		close: () => reports.close(),
		pick(reason) {
			const report = game === null ? null : reports.pick(enterOf(game), reason);
			if (report !== null) play.send('report', report);
		},
	};

	// The server's time, read a few times a second during a question only, where the timer moves from
	// the options' opening to answering's close, and read again as the options open, rather than at
	// the next of those reads, since answers score by how soon they come. The options show only
	// once it says they're open, and hide again if a new estimate moves it back before then.
	const time = serverNow(given.clock);
	let reads = $state(0);
	const readAgain = (): void => {
		reads += 1;
	};
	const now = $derived.by(() => {
		void reads;
		return game?.phase === 'question' ? time.now : null;
	});
	const reading = $derived(game?.phase === 'question' && isReading(game.view, now));
	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (id) => window.clearTimeout(id),
	};
	$effect(() => {
		if (!reading || game?.phase !== 'question') return;
		return readAt(given.clock, game.view.opensAt, readAgain, timers);
	});
	const countdown = $derived(game && countdownOf(game, screen.deadline, now));
	const category = $derived(game && categoryOf(game));

	// The game's line as it starts, where the room said it started while the player was in it: it
	// shows once, for its few seconds, and the game stays mounted for the rest of it.
	const startLine = $derived(room.current.started);

	// As a round of a match, whose banner over it says which round and holds the match's points, the
	// header shows neither the question's number nor the points.
	const asRound = $derived(room.current.asRound ?? false);

	// A layer of the game's own over its screen: the rules, the end of the game asked, or everyone's
	// points.
	let layer = $state<'rules' | 'end' | 'scores' | null>(null);
	const close = (): void => {
		layer = null;
	};

	// The player's total, as the server counts it: one who watches has none, and in the audience the
	// seat's shows once it has scored, as in every game.
	const total = $derived(
		game === null ? null : chipTotalOf(screen, game.view.scores[screen.you] ?? 0),
	);

	const points = (count: number): string => t('points', { count });

	const sheet = $derived(game === null ? [] : sheetOf(standingsIn(game.view), play));

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

<div class="quiz" out:fade={{ duration: exit() }}>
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
	>
		{#snippet header()}
			<Header
				{kit}
				title={game === null ? '' : titleOf(t, game, asRound)}
				category={category ? { icon: categoryIcon(category.cat), name: category.name } : undefined}
				deadline={countdown?.deadline ?? null}
				urgentUnder={countdown?.urgentUnder ?? 0}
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
		{:else if game.phase === 'question'}
			<Question
				view={game.view}
				{screen}
				{play}
				{reading}
				said={asked.current.note}
				heard={room.current.private}
				sending={waiting('answer')}
				onwaiting={(waits) => (answering = waits)}
			/>
		{:else if game.phase === 'reveal'}
			<Reveal view={game.view} {screen} {play} {reporting} />
		{:else}
			<GameOver view={game.view} {screen} {play} {reporting} sending={waiting('finish')} />
		{/if}
		<ActionNote
			{kit}
			note={asked.current.note}
			step={screen.step}
			say={(refusal) => sayRefusal(t, kit, refusal)}
			onretry={asks.retry}
			centered
		/>
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.quiz {
		height: 100%;
	}

	.unknown {
		margin: 0;
		padding: 24px 0;
		text-align: center;
		opacity: 0.85;
	}
</style>
