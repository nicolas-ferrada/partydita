<script lang="ts">
	// Garabato en cadena's screen: in its frame, under a header with the phase's title, which turn or
	// album, the turn's timer and the rules, with the credit for the bots' doodles under them, the
	// phase the room is in, drawn from its public view and the player's own private one alone. Each
	// turn mounts its work afresh. The host ends the game from the header, asked first. While the room opens again, a banner says so and nothing goes
	// out. A game that started while the player was in the room shows its line over its first phase.
	// What the room refused says why under the phase, or in a turn, under "Listo". A turn needs the
	// screen's height, and a drawing turn fills it, the pad taking what's left, as its place says
	// (`layout.ts`): on a place wider than tall, the phase wider than the column, the pad beside the
	// rest; on a short one, under a header in one row, which turn of how many in the title's place,
	// since the phrase under it says what to do. Its sounds play as the room's news comes. In
	// streamer mode, the phrase to draw shows only in the secret card. The reveal's report of a
	// drawing and the host's hiding of one ask first, over the screen; a drawing the player reported
	// is gone from their screen at once, for as long as the game's screen stays, and kept nowhere else.
	// A round of the Zapping's rules say how it plays: nobody writes, and each album is one card.
	import {
		ActionNote,
		EndGameButton,
		EndGameDialog,
		Frame,
		Header,
		IconButton,
		ICONS,
		namesOf,
		RulesDialog,
		SecretCard,
		Timer,
		type GameContext,
		type Timers,
	} from '@partydita/game-kit';
	import { doodleHide, doodleReport, endGame, readBlob } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { fade } from 'svelte/transition';
	import { createDoodleAsks, type AskKind } from './asks';
	import { createBlobs } from './blobs';
	import { enterOf, headerOf } from './header';
	import { drawLayoutOf } from './layout';
	import { reportStands } from './moderation';
	import AskFirst from './parts/AskFirst.svelte';
	import Watching from './parts/Watching.svelte';
	import Describe from './phases/Describe.svelte';
	import Draw from './phases/Draw.svelte';
	import GameOver from './phases/GameOver.svelte';
	import NextFoot from './phases/NextFoot.svelte';
	import Reveal from './phases/Reveal.svelte';
	import Write from './phases/Write.svelte';
	import type { Play } from './play';
	import { sayRefusal } from './refusals';
	import { screenOf } from './screen';
	import { doodleSounds } from './sounds';
	import type { en } from './texts/en';

	let { context }: { context: GameContext<typeof en> } = $props();

	// Actions that its turn or album guards go without the step: a turn's clock brought forward
	// moves the step, and the work must land anyway.
	const AT_STEP: readonly AskKind[] = ['finish', 'end'];

	// The game's for as long as it's mounted.
	const given = untrack(() => context);
	const { t, kit } = given;
	const room = fromStore(given.room);
	const asks = createDoodleAsks(given.act);
	const asked = fromStore(asks);
	const blobs = createBlobs((id) => given.act(readBlob(id)));

	const screen = $derived(screenOf(room.current));
	const game = $derived(screen.game);
	const heading = $derived(game && headerOf(game, screen.deadline));
	const turn = $derived(
		game?.phase === 'write' || game?.phase === 'draw' || game?.phase === 'describe',
	);
	const count = $derived(
		heading?.count ? t(heading.count.key, { n: heading.count.n, total: heading.count.total }) : '',
	);
	// A drawing turn of the player's own, laid out as the game's place is, under the strip.
	const drawing = $derived(game?.phase === 'draw' && !screen.watching && screen.own !== null);
	let width = $state<number>();
	let height = $state<number>();
	const layout = $derived(drawLayoutOf({ width, height }));
	// The phrase the player draws, which streamer mode keeps in the secret card alone.
	const phrase = $derived(
		game?.phase === 'draw' && screen.own?.prev?.kind === 'text' ? screen.own.prev.text : null,
	);
	const secret = $derived(screen.streamerMode && phrase !== null);

	const sounds = doodleSounds(given.sound, given.clock);
	$effect(() => sounds.hear(screen));
	$effect(() => {
		const timer = window.setInterval(() => sounds.tick(screen), 250);
		return () => window.clearInterval(timer);
	});

	// A turn's field, the phone's keyboard and the pad need the screen's height.
	$effect(() => (turn ? given.claimHeight() : undefined));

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
			if (!screen.live) return Promise.resolve(null);
			return asks.send(kind, action, screen.step, { atStep: AT_STEP.includes(kind) });
		},
		act: (action) => given.act(action),
		blobs,
		claimBack: (onBack, claim) => given.claimBack(onBack, claim),
		sound: sounds,
	};

	const waiting = (kind: AskKind): boolean => asked.current.waiting.includes(kind);

	const startLine = $derived(room.current.started);
	const rules = $derived(
		game?.view.zapping
			? [t('zapping.rule1'), t('rule2'), t('zapping.rule3')]
			: [t('rule1'), t('rule2'), t('rule3')],
	);

	/** A drawing of the reveal, by its album and its step, and its blob for a report. */
	interface Drawn {
		readonly album: number;
		readonly step: number;
		readonly drawing: string;
	}

	// A layer of the game's own over its screen: the rules, the end of the game asked, or a drawing's
	// report or hiding asked.
	let layer = $state.raw<
		| 'rules'
		| 'end'
		| { readonly ask: 'report'; readonly of: Drawn }
		| { readonly ask: 'hide'; readonly of: Omit<Drawn, 'drawing'> }
		| null
	>(null);
	const close = (): void => {
		layer = null;
	};

	// The drawings the player reported, by blob id: gone from their screen for the rest of the game,
	// and kept nowhere but here, as the room keeps nothing of it either. A set replaced whole rather
	// than svelte's reactive one, which the entry would have to share with the game's chunk.
	let reported = $state.raw<ReadonlySet<string>>(new Set());
	// The step whose control went with its drawing, which the focus goes on from.
	let acted = $state.raw<{ readonly album: number; readonly step: number } | null>(null);

	const report = ({ album, step, drawing }: Drawn): void => {
		play.sound.play('tap');
		reported = new Set([...reported, drawing]);
		acted = { album, step };
		void play.send('report', doodleReport(drawing)).then((outcome) => {
			if (!reportStands(outcome)) reported = new Set([...reported].filter((id) => id !== drawing));
		});
	};

	const hide = (album: number, step: number): void => {
		play.sound.play('tap');
		acted = { album, step };
		void play.send('hide', doodleHide(album, step));
	};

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

{#snippet next()}
	{#if game?.phase === 'reveal'}
		<NextFoot view={game.view} {screen} {play} hurrying={waiting('next')} />
	{/if}
{/snippet}

{#snippet secretCard()}
	<SecretCard {kit} memory={given.kitMemory}>
		<span class="phrase">
			<span>{t('draw.card')}</span>
			<strong>{phrase}</strong>
		</span>
	</SecretCard>
{/snippet}

<div
	class="doodle"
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
		enter={game ? enterOf(game) : ''}
		startLine={startLine ? t('startLine') : null}
		covered={layer !== null}
		fill={drawing}
		wide={drawing && layout.beside}
		short={drawing && layout.tight}
		foot={game?.phase === 'reveal' && screen.hosting ? next : undefined}
		secret={secret ? secretCard : undefined}
	>
		{#snippet header()}
			{#if drawing && layout.tight}
				<div class="row">
					<h2 class="count">{count}</h2>
					<Timer
						{kit}
						deadline={heading?.deadline ?? null}
						urgentUnder={heading?.urgentUnder ?? 0}
						clock={play.clock}
					/>
					{@render help()}
				</div>
			{:else}
				<Header
					{kit}
					title={heading ? t(heading.title) : ''}
					aside={count}
					deadline={heading?.deadline ?? null}
					urgentUnder={heading?.urgentUnder ?? 0}
					clock={play.clock}
					{help}
				/>
			{/if}
		{/snippet}

		{#snippet layers()}
			{#if layer === 'rules'}
				<RulesDialog
					{kit}
					{rules}
					credit={t('credit')}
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
			{:else if layer?.ask === 'report'}
				{@const of = layer.of}
				<AskFirst
					{kit}
					ask={t('report.ask')}
					means={t('report.means')}
					yes={t('report.yes')}
					disabled={!screen.live}
					claimBack={play.claimBack}
					onclose={close}
					onyes={() => report(of)}
				/>
			{:else if layer?.ask === 'hide'}
				{@const of = layer.of}
				<AskFirst
					{kit}
					ask={t('hide.ask')}
					means={t('hide.means')}
					yes={t('hide.yes')}
					disabled={!screen.live || waiting('hide')}
					claimBack={play.claimBack}
					onclose={close}
					onyes={() => hide(of.album, of.step)}
				/>
			{/if}
		{/snippet}

		{#if game === null}
			<p class="unknown">{t('unknown')}</p>
		{:else if game.phase === 'reveal'}
			<Reveal
				view={game.view}
				{screen}
				{play}
				liking={waiting('like')}
				{reported}
				hiding={waiting('hide')}
				{acted}
				onreport={(drawing, album, step) =>
					(layer = { ask: 'report', of: { album, step, drawing } })}
				onhide={(album, step) => (layer = { ask: 'hide', of: { album, step } })}
			/>
		{:else if game.phase === 'game_over'}
			<GameOver view={game.view} {screen} {play} sending={waiting('finish')} />
		{:else if screen.watching || screen.own === null}
			<Watching view={game.view} {screen} {play} />
		{:else}
			{#key game.view.turn}
				{#if game.phase === 'write'}
					<Write
						view={game.view}
						{screen}
						{play}
						sending={waiting('done')}
						asking={waiting('idea')}
						{note}
					/>
				{:else if game.phase === 'draw'}
					<Draw view={game.view} {screen} {play} {layout} sending={waiting('done')} {note} />
				{:else}
					<Describe view={game.view} {screen} {play} sending={waiting('done')} {note} />
				{/if}
			{/key}
		{/if}
		<!-- A turn's work says it under "Listo". -->
		{#if !turn || screen.watching || screen.own === null}
			{@render note()}
		{/if}
	</Frame>
</div>

<style>
	/* The game's whole place under the strip, which its frame fills. */
	.doodle {
		height: 100%;
	}

	/* A drawing turn's header on a short place: one row, as tall as a round button, which turn of how
	   many taking what the timer and the rules leave; what doesn't fit wraps under it. */
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--ui-space-2);
		min-height: var(--ui-size-round);
	}

	.count {
		flex: 1 0 auto;
		margin: 0;
		font: var(--ui-text-subheading);
	}

	.unknown {
		margin: 0;
		padding: var(--ui-space-6) 0;
		color: var(--ui-muted);
		text-align: center;
	}

	/* In the secret card, the phrase to draw, big in the card's middle, each size a share of the
	   card's width. */
	.phrase {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: calc(var(--card) * 0.03) calc(var(--card) * 0.08);
		border-radius: var(--ui-radius-field);
		background: var(--ui-primary);
		color: var(--ui-ink);
		font-size: max(12px, calc(var(--card) * 0.075));
		font-weight: 700;
		line-height: 1.2;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.phrase strong {
		font-size: max(14px, calc(var(--card) * 0.1));
		font-weight: 700;
		line-height: 1.15;
	}
</style>
