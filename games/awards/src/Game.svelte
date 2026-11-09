<script lang="ts">
	// The night's awards' screen, as the production client's: in its frame, under the ceremony's title
	// alone, with no timer, no points and no rules, and the host's "End game", asked first, through
	// the whole ceremony; the phase the room is in, drawn from its public view, coming in again as the
	// phase or the award on screen changes, or, for a phase this version can't read, that it doesn't
	// show here and goes on anyway; and under it, to the host who's seated, "Next", the same button
	// from the title card through the last award, so that the focus stays on it, waiting through each
	// award's drumroll. While the room opens again, a banner says so and nothing goes out. A refusal
	// says why under the phase. Nobody plays: everyone in the room watches the same ceremony. For now,
	// an award and the night's table open on their own words alone, as the production client's: the
	// award's place among them, and the table's title; the rest of each comes with its own screen.
	import {
		ActionNote,
		EndGameButton,
		EndGameDialog,
		Frame,
		GameButton,
		Header,
		readAt,
		type GameContext,
		type Timers,
	} from '@partydita/game-kit';
	import { endGame, type Action } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { askAwards, type AskKind } from './asks';
	import { nextAction, nextOf } from './next';
	import Intro from './phases/Intro.svelte';
	import type { Play } from './play';
	import { sayRefusal } from './refusals';
	import { enterOf, screenOf } from './screen';
	import type { en } from './texts/en';

	let { context }: { context: GameContext<typeof en> } = $props();

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const asks = askAwards(given.act);
	const asked = fromStore(asks);

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);

	const play: Play = { t, kit, clock: given.clock };

	const send = (kind: AskKind, action: Action<string>): void => {
		if (!screen.live) return;
		void asks.send(kind, action, screen.step);
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// The server's clock, read with each snapshot, and again as the award on screen reveals its
	// winners rather than at a countdown's next read, so that "Next" stops waiting then.
	let reads = $state(0);
	const now = $derived.by(() => {
		void reads;
		void game;
		return given.clock.now();
	});
	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (id) => window.clearTimeout(id),
	};
	$effect(() => {
		if (game?.phase !== 'award') return;
		return readAt(
			given.clock,
			game.view.revealAt,
			() => {
				reads += 1;
			},
			timers,
		);
	});
	const next = $derived(nextOf(game, screen, now));

	const pressNext = (): void => {
		const action = game === null ? null : nextAction(game);
		if (action !== null) send('next', action);
	};

	// A layer of the game's own over its screen: the end of the ceremony asked.
	let layer = $state<'end' | null>(null);
	const close = (): void => {
		layer = null;
	};

	// The game fades out as it ends, unless the player asks for less motion.
	const exit = (): number =>
		window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200;
</script>

{#snippet end()}
	<EndGameButton {kit} disabled={!screen.live || waiting('end')} onclick={() => (layer = 'end')} />
{/snippet}

{#snippet nextButton()}
	<div class="next">
		<GameButton
			text
			narrow
			waiting={next === 'waiting' || !screen.live || waiting('next')}
			onclick={pressNext}
		>
			{t('next')}
		</GameButton>
	</div>
{/snippet}

<div class="awards" out:fade={{ duration: exit() }}>
	<Frame
		{kit}
		live={screen.live}
		enter={enterOf(game)}
		covered={layer !== null}
		after={next === 'none' ? undefined : nextButton}
	>
		{#snippet header()}
			<!-- The production client's bar: the title, and the host's "End game" at its end. -->
			<Header
				{kit}
				title={t('title')}
				deadline={null}
				clock={given.clock}
				{...screen.hosting ? { aside: end } : {}}
			/>
		{/snippet}

		{#snippet layers()}
			{#if layer === 'end'}
				<EndGameDialog
					{kit}
					disabled={!screen.live}
					claimBack={(onBack) => given.claimBack(onBack)}
					onclose={close}
					onend={() => send('end', endGame())}
				/>
			{/if}
		{/snippet}

		{#if game === null}
			<p class="muted">{t('unknown')}</p>
		{:else if game.phase === 'intro'}
			<Intro view={game.view} {play} />
		{:else if game.phase === 'award'}
			<p class="muted">{t('awardOf', { n: game.view.index + 1, total: game.view.total })}</p>
		{:else}
			<h3 class="table">{t('tableTitle')}</h3>
		{/if}
		<ActionNote
			{kit}
			note={asked.current.note}
			step={screen.step}
			say={(refusal) => sayRefusal(kit, refusal)}
			onretry={asks.retry}
			centered
		/>
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.awards {
		height: 100%;
	}

	h3,
	p {
		margin: 0;
		text-align: center;
	}

	/* The production client's night's table's title, 24/900. */
	.table {
		font-size: 24px;
		font-weight: 900;
	}

	.muted {
		color: rgb(255 255 255 / 70%);
	}

	/* Under the phase and what it says of a refusal, centered, as the production client's. */
	.next {
		display: flex;
		justify-content: center;
		padding-top: 16px;
	}
</style>
