<script lang="ts">
	// The night's awards' screen, as the production client's: in its frame, under the ceremony's title,
	// with no timer, no points and no rules, an award's place among them in a chip at the title's end,
	// and under it, the host's "End game", asked first, through the whole ceremony; the phase the room
	// is in, drawn from its public view, coming in again as the phase or the award on screen changes,
	// the title card and each award in the middle of the place's height, or, for a phase this version
	// can't read, that it doesn't show here and goes on anyway; and at its foot on a phone, right under
	// it at its right on a computer, to the host who's seated, "Next", the same button from the title
	// card through the last award, so that the focus stays on it, waiting through each award's drumroll.
	// While the room opens again, a banner says so and nothing goes out. A refusal says why under the
	// phase. Nobody plays: everyone in the room watches the same ceremony. Each
	// award beats its drumroll and reveals its winners on the server's clock, so that every screen
	// does at once. The night's table ends it, where the host who's seated may go back to the lobby.
	// What this screen sees happen plays its sounds, and the strip over it reacts at each reveal and
	// as the night's table comes, and moves in on the last of the night, left dizzy, as the consolation
	// prize is revealed, and on the MVP as it's revealed. The ceremony asks for the screen's height
	// from the title card through the last award.
	import {
		ActionNote,
		EndGameButton,
		EndGameDialog,
		followMoments,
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
	import { cueStrip } from './cues';
	import { drumrollOf } from './drumroll';
	import { needsHeight } from './height';
	import { awardMomentIn, momentWords, type AwardMoment } from './moment';
	import { ceremonyNames } from './names';
	import { followNews, seenOf } from './news';
	import { nextAction, nextOf } from './next';
	import Award from './phases/Award.svelte';
	import Intro from './phases/Intro.svelte';
	import Table from './phases/Table.svelte';
	import type { Play } from './play';
	import { sayRefusal } from './refusals';
	import { atTableOf, enterOf, screenOf } from './screen';
	import { awardsSounds } from './sounds';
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
	// The award on screen's place among the ceremony's, from the view.
	const place = $derived(
		game?.phase === 'award'
			? t('awardOf', { n: game.view.index + 1, total: game.view.total })
			: null,
	);

	const send = (kind: AskKind, action: Action<string>): void => {
		if (!screen.live) return;
		void asks.send(kind, action, screen.step);
	};

	const play: Play = {
		t,
		kit,
		clock: given.clock,
		seatOf: (id) => screen.seats.get(id),
		games: given.games,
		...ceremonyNames(
			kit,
			() => screen,
			() => game?.view.names ?? {},
		),
		send,
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	// The server's clock, read with each snapshot, and again at each of the award on screen's drum
	// beats and as it reveals its winners, rather than at a countdown's next read, so that the card
	// beats and reveals, and "Next" stops waiting, on time and together.
	let reads = $state(0);
	const now = $derived.by(() => {
		void reads;
		void game;
		return given.clock.now();
	});
	const roll = $derived(game?.phase === 'award' ? drumrollOf(game.view, now) : null);
	const upcoming = $derived(roll?.next ?? null);
	const timers: Timers = {
		setTimeout: (run, ms) => window.setTimeout(run, ms),
		clearTimeout: (id) => window.clearTimeout(id),
	};
	$effect(() => {
		if (upcoming === null) return;
		return readAt(
			given.clock,
			upcoming,
			() => {
				reads += 1;
			},
			timers,
		);
	});
	const next = $derived(nextOf(game, screen, now));

	// What this screen sees happen, as it draws the ceremony and reads the clock at each beat and as
	// the winners show: its sounds, the strip's reactions, and the consolation prize's and the MVP's
	// moments, which hold nothing back, each once.
	const hear = followNews();
	const sounds = awardsSounds(given.sound);
	const cue = cueStrip(given.strip);
	const moments = followMoments<AwardMoment | null, AwardMoment>(
		(_, found) => found,
		given.strip,
		(moment) => momentWords(t, play.nameOf, moment),
		() => {},
	);
	$effect(() => {
		const news = hear(seenOf(screen, now));
		const atTable = atTableOf(screen);
		sounds.hear(news, screen.you);
		cue(news, atTable);
		moments(awardMomentIn(news, atTable), screen.deadline);
	});

	// On a phone, an award's card shows under the strip only as its band: one ask from the title card
	// through the last award.
	const tall = $derived(needsHeight(game));
	$effect(() => (tall ? given.claimHeight() : undefined));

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
		<GameButton waiting={next === 'waiting' || !screen.live || waiting('next')} onclick={pressNext}>
			{t('next')}
		</GameButton>
	</div>
{/snippet}

<div class="awards" out:fade={{ duration: exit() }}>
	<Frame
		{kit}
		live={screen.live}
		crowd={screen.crowd}
		share={given.share}
		enter={enterOf(game)}
		fill={game?.phase === 'intro' || game?.phase === 'award' ? 'middle' : false}
		covered={layer !== null}
		after={next === 'none' ? undefined : nextButton}
	>
		{#snippet header()}
			<!-- The title, with the award's place among them in a chip at its end; under it, the host's
			     "End game" at the row's end, where a game's header keeps it. -->
			<Header
				{kit}
				title={t('title')}
				deadline={null}
				clock={given.clock}
				{...place === null ? {} : { aside: place }}
				{...screen.hosting ? { help: end } : {}}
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
			{#if roll !== null}
				<Award view={game.view} {play} {roll} />
			{/if}
		{:else}
			<Table view={game.view} {screen} {play} sending={waiting('finish')} />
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

	p {
		margin: 0;
		text-align: center;
	}

	.muted {
		color: var(--ui-muted);
	}

	/* The host's main action, under the phase and what it says of a refusal: on a phone, at the place's
	   foot, where the title card and an award fill it. */
	.next {
		flex: none;
		padding-top: var(--ui-space-4);
	}

	/* On a computer, at the right, as wide as its words with room around them, taller, as an
	   answer, in a subheading's words, as the founder's design boards draw the host's controls. */
	:global(html[data-layout='computer']) .next {
		--ui-size-control: var(--ui-size-option);
		--ui-text-button: var(--ui-text-subheading);
		display: flex;
		justify-content: flex-end;
	}

	:global(html[data-layout='computer']) .next > :global(.button) {
		width: auto;
		margin-inline: 0;
		padding-inline: var(--ui-space-7);
	}
</style>
