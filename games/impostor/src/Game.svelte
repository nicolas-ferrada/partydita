<script lang="ts">
	// The Impostor's screen: the phase the room is in, drawn from its public view and the player's
	// own private one alone, under a bar with the round, its category and the phase's countdown. The
	// host's controls show only to the host, and the server says no to anyone else. While the room
	// opens again, the screen says so and nothing goes out; one who watches is told they'll play the
	// next round. Under a phase that doesn't show the scores itself, a button opens them in place.
	// The strip over it points, marks whose turn it is and reacts as the game goes, and as a round's
	// result comes, its moment moves in on the impostor, which the scoreboard waits for. Its sounds
	// play as the room's news comes.
	import type { GameContext, Timers } from '@partydita/game-kit';
	import { AUDIENCE_SEAT, endGame } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { createAsks, type AskKind } from './asks';
	import { cueStrip } from './cues';
	import { followMoments, OUTCOME_TEXTS } from './moment';
	import Bar from './parts/Bar.svelte';
	import Confirm from './parts/Confirm.svelte';
	import Note from './parts/Note.svelte';
	import Scores from './parts/Scores.svelte';
	import Clues from './phases/Clues.svelte';
	import Discussion from './phases/Discussion.svelte';
	import Guess from './phases/Guess.svelte';
	import Podium from './phases/Podium.svelte';
	import RoleReveal from './phases/RoleReveal.svelte';
	import RoundResult from './phases/RoundResult.svelte';
	import Vote from './phases/Vote.svelte';
	import VoteResult from './phases/VoteResult.svelte';
	import type { Play } from './play';
	import { screenOf } from './screen';
	import { impostorSounds } from './sounds';
	import type { en } from './texts/en';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const room = fromStore(given.room);
	const strip = fromStore(given.strip);
	const asks = createAsks(given.act);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
	const atTable = $derived(strip.current.atTable);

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
		t: given.t,
		kit: given.kit,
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
			id === AUDIENCE_SEAT
				? given.t('name.audience')
				: (screen.seats.get(id)?.name ?? given.t('name.gone')),
		send(kind, action) {
			if (screen.live) void asks.send(kind, action, screen.step);
		},
		act: (action, options) => given.act(action, options),
		claimBack: (onBack) => given.claimBack(onBack),
		sound: sounds,
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// While the round's moment plays over the screen, its result holds the scoreboard back, so that
	// it rises into place as the moment gives the screen back. Asked before the screen draws the
	// result, so that the scoreboard never shows first.
	let held = $state(false);
	const moments = followMoments(
		given.strip,
		({ impostor, outcome }) => ({
			title: given.t('result.impostor', { name: play.nameOf(impostor) }),
			detail: given.t(OUTCOME_TEXTS[outcome]),
		}),
		(on) => (held = on),
	);
	$effect.pre(() => moments(game, screen.deadline));

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet note()}
	<Note note={asked.current.note} step={screen.step} {play} onretry={asks.retry} />
{/snippet}

<div class="impostor" out:fade={{ duration: exit() }}>
	{#if game}
		<Bar view={game.view} deadline={screen.deadline} {play} />
	{/if}
	{#if !screen.live}
		<p class="held" role="status">{play.t('bar.reconnecting')}</p>
	{/if}
	{#if screen.watching && game?.phase !== 'game_over'}
		<p class="watching">{play.t('bar.watching')}</p>
	{/if}

	{#if game === null}
		<p class="unknown">{play.t('unknown')}</p>
	{:else if game.phase === 'role_reveal'}
		<RoleReveal view={game.view} {screen} {play} waiting={waiting('ack')} />
		{@render note()}
	{:else if game.phase === 'clues'}
		<Clues view={game.view} {screen} {play} sending={waiting('clue')} {note} />
	{:else if game.phase === 'discussion'}
		<Discussion
			view={game.view}
			{screen}
			{play}
			{atTable}
			waiting={{ mark: waiting('mark'), ready: waiting('ready') }}
			{note}
		/>
	{:else if game.phase === 'vote'}
		<Vote view={game.view} {screen} {play} {atTable} sending={waiting('vote')} {note} />
	{:else if game.phase === 'vote_result'}
		<VoteResult view={game.view} {play} />
		{@render note()}
	{:else if game.phase === 'impostor_guess'}
		<Guess view={game.view} {screen} {play} sending={waiting('guess')} {note} />
	{:else if game.phase === 'round_result'}
		<RoundResult view={game.view} {screen} {play} board={!held} sending={waiting('next')} {note} />
	{:else}
		<Podium view={game.view} {screen} {play} sending={waiting('finish')} {note} />
	{/if}

	{#if game !== null && game.phase !== 'round_result' && game.phase !== 'game_over'}
		<Scores view={game.view} {play} />
	{/if}

	{#if screen.hosting && game !== null && game.phase !== 'game_over'}
		<section class="host">
			<h2>{play.t('host.title')}</h2>
			<Confirm
				label={play.t('host.endGame')}
				question={play.t('host.endGameAsk')}
				confirm={play.t('host.endGame')}
				cancel={play.t('ask.cancel')}
				danger
				disabled={!screen.live || waiting('end')}
				claimBack={play.claimBack}
				onconfirm={() => play.send('end', endGame())}
			/>
		</section>
	{/if}
</div>

<style>
	/* A column as wide as a phone, and no wider than reads well on a computer, under the strip. */
	.impostor {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 16px;
		width: 100%;
		max-width: 640px;
		margin: 0 auto;
		padding: 4px 16px 32px;
		white-space: normal;
	}

	p {
		margin: 0;
	}

	.held,
	.watching {
		padding: 8px 12px;
		border-radius: 12px;
		background: rgb(255 255 255 / 10%);
		font-size: 0.9375rem;
		text-align: center;
	}

	.held {
		background: rgb(255 209 102 / 20%);
	}

	.unknown {
		padding: 24px 0;
		text-align: center;
		opacity: 0.85;
	}

	.host {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
		margin-top: 8px;
		padding-top: 16px;
		border-top: 1px solid rgb(255 255 255 / 15%);
	}

	.host h2 {
		margin: 0;
		font-size: 0.875rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		opacity: 0.75;
		text-transform: uppercase;
	}
</style>
