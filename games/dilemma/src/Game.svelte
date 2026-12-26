<script lang="ts">
	// Dilemma's screen, as the production client's: in its frame, under a header that asks the
	// question, with the dilemma's number at its end and its category on its own line under it, or
	// the game's end, the player's points, the timer and the rules, the phase the room is in, drawn
	// from its public view, coming in as the phase or the dilemma changes. The host ends the game
	// from the header, asked first. While the room opens again, a banner says so and nothing goes
	// out. A game that started while the player was in the room shows its line over its first phase.
	// Someone in the audience picks as the audience's seat, each pick a vote they may change, which
	// the screen keeps as theirs, since no view says it, and the device until the reveal.
	// It lays out by its own place, which it measures: while a dilemma is picked and revealed, its two
	// options fill the height, side by side where the place is wide enough, wider then than the
	// column, up to the production client's widest; a low place asks less of the player's line, and a
	// tight one puts the header in one row, the dilemma's number in the question's place. Meanwhile,
	// the game asks for the screen's height, and lets go on the game's end. The strip over it reacts
	// at each reveal and at the game's end, and its sounds play as the room's news comes.
	import {
		ActionNote,
		chipTotalOf,
		CompactChip,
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
		placeFocus,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		sheetOf,
		standingsIn,
		TICK_UNDER_SECONDS,
		Timer,
		type GameContext,
	} from '@partydita/game-kit';
	import { endGame, type DilemmaSide } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import type { AskKind } from './asks';
	import { cueStrip } from './cues';
	import { duelShows, enterOf, headerOf, wideOf } from './header';
	import { categoryIconOf } from './icons';
	import { layoutOf } from './layout';
	import Choose from './phases/Choose.svelte';
	import GameOver from './phases/GameOver.svelte';
	import Reveal from './phases/Reveal.svelte';
	import type { Play } from './play';
	import { refusalOf, sayRefusal, type Refusal } from './refusals';
	import { screenOf } from './screen';
	import { dilemmaSounds } from './sounds';
	import type { en } from './texts/en';
	import { audienceQuestionOf, createVotes, keptVotesOn, votedOn } from './vote';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	// What someone in the audience voted, as the screen keeps it: the room keeps their last vote with
	// no view of it, so the halves show it and the reveal marks it, never the seat's. Every action
	// goes through the votes, which hear what the room made of a vote, "Try again" included. The
	// device keeps it too, which brings it back after a reload, until the dilemma's reveal.
	const kept = keptVote(given.kitMemory ?? FORGETFUL);
	const votes = createVotes(
		given.act,
		untrack(() => keptVotesOn(kept, screenOf(room.current))),
	);
	const voted = fromStore(votes);
	const asks = createAsks<AskKind, Refusal>(votes.act, refusalOf);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);

	// The device keeps what shows as the audience's vote on the dilemma, and forgets it as the
	// screen moves on from the dilemma, as to its reveal.
	$effect(() => {
		const question = audienceQuestionOf(screen);
		kept.follow(question);
		if (question !== null && game !== null) {
			kept.keep(question, votedOn(voted.current, game.view.index));
		}
	});

	// As a round of a match, whose banner over it says which round and holds the match's points, the
	// header shows neither the dilemma's number nor the points.
	const asRound = $derived(room.current.asRound ?? false);
	const heading = $derived(game && headerOf(game, screen.deadline, asRound));

	const cue = cueStrip(given.strip);
	$effect(() => cue(game));

	// As the room's news comes, and the pick's last seconds a few times a second while it waits on
	// the player, as the pick tells the side it shows as theirs.
	const sounds = dilemmaSounds(given.sound, given.clock);
	let shown: DilemmaSide | null = null;
	$effect(() => sounds.hear(screen, voted.current));
	$effect(() => {
		const timer = window.setInterval(() => sounds.tick(screen, shown), 250);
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
			if (!screen.live) return;
			sounds.asked(kind);
			void asks.send(kind, action, screen.step);
		},
		vote(sent, action) {
			if (!screen.live) return;
			sounds.asked('pick');
			votes.cast(action, sent);
			void asks.send('pick', action, screen.step);
		},
		votedOn: (index) => votedOn(voted.current, index),
		claimBack: (onBack) => given.claimBack(onBack),
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// The game's line as it starts, where the room said it started while the player was in it: it
	// shows once, for its few seconds, and the game stays mounted for the rest of it.
	const startLine = $derived(room.current.started);

	// A layer of the game's own over its screen: the rules, the end of the game asked, or everyone's
	// points.
	let layer = $state<'rules' | 'end' | 'scores' | null>(null);
	const close = (): void => {
		layer = null;
	};

	// The game's own place, as the page lays it out, which the duel's layout follows.
	let width = $state<number>();
	let height = $state<number>();
	const layout = $derived(layoutOf({ width, height }));

	// While the two options show, they fill the screen's height, which the game asks for: through the
	// pick and the reveal, one ask, let go on the game's end.
	const duel = $derived(duelShows(game));
	$effect(() => (duel ? given.claimHeight() : undefined));

	// The half that last had the focus, through the reveal, which the next dilemma's in its place
	// takes: each half is marked by its side.
	const halves = placeFocus('data-half');

	// The player's total, as the server counts it: one who watches has none, and in the audience the
	// seat's shows once it has scored, as in every game.
	const total = $derived(
		game === null ? null : chipTotalOf(screen, game.view.scores[screen.you] ?? 0),
	);

	const points = (count: number): string => t('points', { count });

	const sheet = $derived(game === null ? [] : sheetOf(standingsIn(game.view), play));

	// The question while a dilemma is picked and revealed, and the game's end's own: empty while the
	// view can't be read.
	const title = $derived.by((): string => {
		if (game === null) return '';
		return game.phase === 'game_over' ? t('phase.game_over') : t('question');
	});
	// Which dilemma of how many, none in a round, whose banner says which.
	const count = $derived(heading?.count ? t('dilemmaOf', heading.count) : '');
	// In one row, the dilemma's number where the question was, or the game's end's own title.
	const short = $derived(game?.phase === 'game_over' ? title : count);

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet category()}
	{#if heading?.category}
		<CompactChip icon={categoryIconOf(heading.category.cat)} label={heading.category.catName} />
	{/if}
{/snippet}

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

<div
	class="dilemma"
	out:fade={{ duration: exit() }}
	bind:clientWidth={width}
	bind:clientHeight={height}
	onfocusin={(event) => halves.moved(event.target)}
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
		fill={duel}
		wide={wideOf(game, layout)}
		short={duel && layout.tight}
	>
		{#snippet header()}
			{#if layout.tight}
				<!-- The production client's tight header: everything in one row, the category taking what's
				     left, cut short where it doesn't fit; what doesn't fit at all wraps under it. -->
				<div class="row">
					{#if short !== ''}
						<h2 class="title">{short}</h2>
					{/if}
					<div class="category">{@render category()}</div>
					{@render score()}
					<Timer
						{kit}
						deadline={heading?.deadline ?? null}
						urgentUnder={heading?.urgentUnder ?? TICK_UNDER_SECONDS}
						clock={play.clock}
					/>
					{@render help()}
				</div>
			{:else}
				<Header
					{kit}
					{title}
					aside={count}
					category={heading?.category
						? { icon: categoryIconOf(heading.category.cat), name: heading.category.catName }
						: undefined}
					deadline={heading?.deadline ?? null}
					urgentUnder={heading?.urgentUnder ?? TICK_UNDER_SECONDS}
					clock={play.clock}
					{asRound}
					{score}
					{help}
				/>
			{/if}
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
		{:else if game.phase === 'choose'}
			<Choose
				view={game.view}
				{play}
				{screen}
				{layout}
				said={asked.current.note}
				heard={room.current.private}
				focus={halves}
				onshown={(side) => (shown = side)}
			/>
		{:else if game.phase === 'reveal'}
			<Reveal
				view={game.view}
				{play}
				watching={screen.watching}
				member={screen.inAudience ? { voted: play.votedOn(game.view.index) } : undefined}
				{layout}
			/>
		{:else if game.phase === 'game_over'}
			<GameOver view={game.view} {screen} {play} sending={waiting('finish')} />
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
	.dilemma {
		height: 100%;
	}

	/* One row, as the production client's tight header, of the header's own pieces: the dilemma's
	   number, its category, the points, the timer and the rules, as tall as a round button. */
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--ui-space-2);
		min-height: var(--ui-size-round);
	}

	.title {
		flex: none;
		margin: 0;
		font: var(--ui-text-subheading);
	}

	/* The category takes the row's room left, from its start, and gives it up first. */
	.category {
		display: flex;
		flex: 1 1 0;
		min-width: 0;
	}

	.unknown {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		text-align: center;
	}
</style>
