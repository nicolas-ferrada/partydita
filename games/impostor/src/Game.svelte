<script lang="ts">
	// The Impostor's screen, as the production client's: in its frame, under a header with the
	// phase's title, the round, its category, the player's points, the timer and the rules, the phase
	// the room is in, drawn from its public view and the player's own private one alone, coming in as
	// it changes. The host ends the game from the header, asked first. While the room opens again, a
	// banner says so and nothing goes out. A game that started while the player was in the room shows
	// its line over its first phase. The strip over it points, marks whose turn it is and reacts as
	// the game goes, and as a round's result comes, its moment moves in on the impostor, which the
	// ranking waits for. Its sounds play as the room's news comes, the verdict's as it shows.
	import {
		ActionNote,
		categoryIcon,
		createAsks,
		Dialog,
		Frame,
		GameButton,
		Header,
		Icon,
		IconButton,
		ICONS,
		nameOf,
		RulesDialog,
		ScoreChip,
		ScoreSheet,
		standingsOf,
		type GameContext,
		type Timers,
	} from '@partydita/game-kit';
	import { AUDIENCE_SEAT, endGame } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import type { AskKind } from './asks';
	import { cueStrip } from './cues';
	import { followMoments, outcomeText } from './moment';
	import Clues from './phases/Clues.svelte';
	import Discussion from './phases/Discussion.svelte';
	import Guess from './phases/Guess.svelte';
	import Podium from './phases/Podium.svelte';
	import RoleReveal from './phases/RoleReveal.svelte';
	import RoundResult from './phases/RoundResult.svelte';
	import Vote from './phases/Vote.svelte';
	import VoteResult from './phases/VoteResult.svelte';
	import type { Play } from './play';
	import { rankedOf } from './ranked';
	import { refusalOf, sayRefusal, type RefusalText } from './refusals';
	import { screenOf } from './screen';
	import { impostorSounds } from './sounds';
	import type { en } from './texts/en';
	import { sawResultCome, verdictAt, type Seen } from './verdict';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const asks = createAsks<AskKind, RefusalText>(given.act, refusalOf);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);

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

	const play: Play = {
		t,
		kit,
		clock: given.clock,
		timers,
		get you() {
			return screen.you;
		},
		get seats() {
			return room.current.seats;
		},
		seatOf: (id) => screen.seats.get(id),
		nameOf: (id) =>
			id === AUDIENCE_SEAT ? t('name.audience') : (screen.seats.get(id)?.name ?? t('name.gone')),
		labelOf: (id) =>
			nameOf(kit, play.nameOf(id), {
				you: id === screen.you,
				away: screen.seats.get(id)?.away === true,
			}),
		send(kind, action) {
			if (screen.live) void asks.send(kind, action, screen.step);
		},
		act: (action, options) => given.act(action, options),
		claimBack: (onBack) => given.claimBack(onBack),
		sound: sounds,
		memory: given.memory,
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// While the round's moment plays over the screen, its result holds the ranking back, so that it
	// moves into place as the moment gives the screen back. Asked before the screen draws the result,
	// so that the ranking never shows first.
	let held = $state(false);
	const moments = followMoments(
		given.strip,
		({ impostor, outcome, guess }) => ({
			title: t('round.impostorWas', { name: play.nameOf(impostor) }),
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

	// The player's total, as the server counts it: one who watches has none. While the round's moment
	// plays, the total from before it, so that it counts up as the screen comes back.
	const total = $derived.by(() => {
		if (game === null || screen.watching) return null;
		const now = game.view.scores[screen.you] ?? 0;
		const gained =
			game.phase === 'round_result' && held ? (game.view.result.points[screen.you] ?? 0) : 0;
		return now - gained;
	});

	const sheet = $derived.by(() => {
		if (game === null) return [];
		const ids = rankedOf(game.view);
		return standingsOf(
			Object.fromEntries(ids.map((id) => [id, game.view.scores[id] ?? 0])),
			ids,
		).map(({ id, total }) => ({
			id,
			seat: play.seatOf(id),
			name: nameOf(kit, play.nameOf(id), { you: id === screen.you }),
			total,
		}));
	});

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet note()}
	<ActionNote
		{kit}
		note={asked.current.note}
		step={screen.step}
		say={(text) => sayRefusal(t, text)}
		onretry={asks.retry}
	/>
{/snippet}

<div class="impostor" out:fade={{ duration: exit() }}>
	<Frame
		{kit}
		live={screen.live}
		enter={game ? `${game.phase}:${game.view.round}:${game.view.runoff}` : ''}
		startLine={startLine ? t('startLine') : null}
		covered={layer !== null}
	>
		{#snippet header()}
			<Header
				{kit}
				{title}
				aside={game ? t('round', { round: game.view.round, total: game.view.totalRounds }) : ''}
				deadline={screen.deadline}
				clock={play.clock}
			>
				{#snippet detail()}
					{#if game && game.view.category.id !== ''}
						<Icon icon={categoryIcon(game.view.category.id)} size={16} />
						<span class="category">{game.view.category.name}</span>
					{/if}
				{/snippet}
				{#snippet score()}
					{#if game}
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
						<GameButton
							text
							narrow
							disabled={!screen.live || waiting('end')}
							onclick={() => (layer = 'end')}
						>
							{t('host.endGame')}
						</GameButton>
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
				<Dialog claimBack={play.claimBack} onclose={close}>
					{t('host.endAsk')}
					{#snippet actions()}
						<GameButton text narrow onclick={close}>{t('host.cancel')}</GameButton>
						<GameButton
							narrow
							disabled={!screen.live}
							onclick={() => {
								close();
								play.send('end', endGame());
							}}
						>
							{t('host.endGame')}
						</GameButton>
					{/snippet}
				</Dialog>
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
			<Clues
				view={game.view}
				{screen}
				{play}
				sending={waiting('clue')}
				said={asked.current.note}
				{note}
			/>
		{:else if game.phase === 'discussion'}
			<Discussion
				view={game.view}
				{screen}
				{play}
				waiting={{ mark: waiting('mark'), ready: waiting('ready') }}
				{note}
			/>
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
			<Guess view={game.view} {screen} {play} sending={waiting('guess')} {note} />
		{:else if game.phase === 'round_result'}
			<RoundResult
				view={game.view}
				{screen}
				{play}
				board={!held}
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

	.category {
		min-width: 0;
		overflow: hidden;
		color: rgb(255 255 255 / 70%);
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.unknown {
		margin: 0;
		padding: 24px 0;
		text-align: center;
		opacity: 0.85;
	}
</style>
