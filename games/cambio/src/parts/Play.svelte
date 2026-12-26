<script lang="ts">
	// The block on the stage, on the server's clock, 60 steps a second: before it, what changed and
	// its countdown, with who fell in the last one; then each microgame in turn, played by taps on the
	// one button where the player plays, on past its goal and past any miss until its play ends, each
	// result sent as it does; after the last one, a wait for the others. The block before stays until
	// its last result has had its payoff, however soon the next one comes. The hearts go in the stage's
	// slot, or as a round of the Zapping, which has none, each one's tally of its microgames, whose
	// countdown says how many it has; the player's own heart breaks as they miss, while the play goes
	// on; and once a microgame ends, everyone's points in it, side by side, by their faces, with 2 the
	// pair's score beside their hearts. Each face carries its total of the match, and as a microgame
	// ends, the stage holds still for an instant while the points just made are paid into it. Where the
	// player watches, each microgame shows still at its start, and nothing they press goes out, while
	// everyone else's verdicts show over their faces as they come. A screen reader hears each order, the
	// goal met, a miss and that the play goes on, how each play ended and everyone's points and totals,
	// or as it watches, how each other player's did. As the room comes back, what it hasn't answered
	// goes out again. A beat follows the blocks' speed, its last ticks before each change a fuse and the
	// change itself a hit, a jingle plays between them, each order's finger is heard as it taps, and a
	// perfect's note rises with its streak.
	import {
		namesList,
		type GameSeat,
		type GameSound,
		type GameTranslate,
		type ServerClock,
	} from '@partydita/game-kit';
	import ActionStage from '@partydita/game-kit/ActionStage';
	import { localSoundsOf, SOUND_FILES, SOUND_GAINS } from '@partydita/game-kit/sound';
	import { startStepLoop } from '@partydita/game-kit/stepLoop';
	import type { CambioPrivateView, CambioView, Character } from '@partydita/protocol';
	import { untrack } from 'svelte';
	import {
		BEAT_GAIN,
		BEAT_SOUND,
		followBeat,
		FUSE_GAIN,
		fuseRateOf,
		HIT_SOUND,
		JINGLE_SOUND,
	} from '../beat';
	import { castOf } from '../cast';
	import { endedAt, extrasOf } from '../extras';
	import { madeOf, stripOf } from '../hearts';
	import { marksOf } from '../marks';
	import { VERBS } from '../microgames';
	import { followNews } from '../news';
	import { NOTE_SOUND, noteRateOf } from '../note';
	import { followOrder, TAP_SOUND } from '../order';
	import type { Plays } from '../plays';
	import { createRunner, type Result, type Shown } from '../runner';
	import type { en } from '../texts/en';
	import { ROW, stripRows } from '../stripRows';
	import { totalsOf } from '../total';
	import Hearts from './Hearts.svelte';
	import Scene from './Scene.svelte';

	let {
		view,
		open,
		plays,
		own,
		live,
		you,
		t,
		clock,
		sound,
		seatOf,
		nameOf,
		onresult,
	}: {
		view: CambioView;
		/** The phase plays the block: results may go out. */
		open: boolean;
		plays: Plays;
		own: CambioPrivateView;
		live: boolean;
		you: string;
		t: GameTranslate<typeof en>;
		clock: ServerClock;
		sound: GameSound;
		seatOf: (id: string) => GameSeat | undefined;
		nameOf: (id: string) => string;
		/** Sends a microgame's result. */
		onresult: (result: Result) => void;
	} = $props();

	const audio = untrack(() => sound);
	const sounds = localSoundsOf(audio, [
		'tap',
		'correct',
		'pop',
		'wrong',
		NOTE_SOUND,
		BEAT_SOUND,
		HIT_SOUND,
		JINGLE_SOUND,
	]);
	/** How loud a miss that costs nothing more is, against the one that cost the heart. */
	const FREE_MISS_GAIN = 0.35;
	// The beat, its fuse, the change's hit and the jingle, at once or not at all, as the device's
	// own play is.
	const beat = followBeat({
		beat: () => audio.playNow?.(SOUND_FILES[BEAT_SOUND], BEAT_GAIN),
		fuse: (left) => audio.playNow?.(SOUND_FILES[BEAT_SOUND], FUSE_GAIN, fuseRateOf(left)),
		hit: () => audio.playNow?.(SOUND_FILES[HIT_SOUND]),
		jingle: (rate) => audio.playNow?.(SOUND_FILES[JINGLE_SOUND], undefined, rate),
	});
	// Each order's finger, heard as it taps, the same way.
	const order = followOrder(() => sounds.play(TAP_SOUND));
	const runner = createRunner({
		send: (result) => onresult(result),
		sound: sounds.play,
		miss: (costs) => {
			audio.playNow?.(SOUND_FILES.wrong, costs ? SOUND_GAINS.wrong : FREE_MISS_GAIN);
		},
		// A perfect's note, higher with each one in a row, at once or not at all as the rest.
		note: (streak) =>
			audio.playNow?.(SOUND_FILES[NOTE_SOUND], SOUND_GAINS[NOTE_SOUND], noteRateOf(streak)),
	});

	// The views as they come, and as it mounts, so that its first frame already draws the block.
	const see = (): void => runner.see(view, plays, own, open, clock.now());
	untrack(see);
	$effect.pre(see);

	// Coming back, what the room may have lost with the socket goes out again.
	let wasLive = untrack(() => live);
	$effect(() => {
		if (live && !wasLive) runner.resend();
		wasLive = live;
	});

	// What a frame draws, and when, on the server's clock: null before it's known.
	const first = untrack(() => clock.now());
	let now = $state<number | null>(first);
	let shown = $state.raw<Shown | null>(first === null ? null : runner.shown(first));
	const loop = (): (() => void) => {
		const steps = startStepLoop({
			step: () => {
				const time = clock.now();
				if (time !== null) runner.update(time);
			},
			draw: () => {
				const time = clock.now();
				now = time;
				shown = time === null ? null : runner.shown(time);
				if (time !== null && shown !== null) {
					beat(shown, time);
					order(shown, time);
				}
			},
		});
		return () => steps.stop();
	};

	const hear = followNews();
	const news = $derived(hear(view));

	// The block on screen, and how this device took it: the one before, while its last result shows.
	const onScreen = $derived(shown?.view ?? view);
	const playsOnScreen = $derived(shown?.plays ?? plays);
	// The player's own failures in the view's block, as this device sees them, before the room says.
	const fails = $derived(onScreen.block === view.block ? shown?.fails : undefined);
	const strip = $derived(stripOf(view, own, you, fails));

	// Who the microgames draw, as each one's seat says what they wear.
	const cast = $derived(castOf(onScreen, you, playsOnScreen, (id) => seatOf(id) !== undefined));
	const wearOf = (id: string | null): Character | null =>
		id === null ? null : (seatOf(id)?.character ?? null);
	const star = $derived(wearOf(cast.star));
	const turners = $derived([wearOf(cast.turners[0]), wearOf(cast.turners[1])] as const);

	const moment = $derived(shown?.moment.kind ?? 'before');
	const seconds = $derived(
		now === null ? null : Math.max(1, Math.ceil((view.startsAt - now) / 1000)),
	);
	const fell = $derived.by(() => {
		const out = view.last?.out ?? [];
		if (out.length === 0) return null;
		const names = namesList(out.map(nameOf), t('and'));
		return t(out.length === 1 ? 'fell.one' : 'fell.many', { names });
	});
	const watchLine = $derived.by(() => {
		if (plays !== 'watch') return null;
		return view.players.includes(you) ? t('out') : t('watching');
	});

	const verbOf = (scene: NonNullable<Shown['scene']>): string => t(VERBS[scene.id]);

	const newsLine = $derived(t(`news.${news ?? 'ready'}`));
	const record = $derived(
		view.mode === 'duo' && view.block <= 1 && view.record > 0
			? t('record', { record: view.record })
			: null,
	);
	// As a round of the Zapping, how many microgames its one block has.
	const round = $derived.by(() => {
		if (view.mode !== 'zapping') return null;
		const count = view.list.length;
		return count === 1 ? t('zapping.one') : t('zapping.many', { count });
	});

	// What a screen reader hears as it changes, since whatever the stage writes is part of its one
	// button: what's coming before the block, each order, the goal met, a miss while the play goes on,
	// how each play ended, or as it watches, how each other player's did, everyone's points once it
	// ended, and the wait after.
	const said = $derived.by(() => {
		if (now === null) return t('syncing');
		if (moment === 'before')
			return [newsLine, round, record, fell].filter((line) => line !== null).join('. ');
		if (moment === 'after') return [extrasLine, t('waiting')].filter(Boolean).join('. ');
		if (shown === null || shown.scene === null) return '';
		const { kind } = shown.moment;
		if (kind === 'order') return `${verbOf(shown.scene)} ${t('tap')}`;
		const points = kind === 'payoff' ? extrasLine : '';
		if (playsOnScreen === 'watch') return [markLine, points].filter(Boolean).join('. ');
		if (shown.passed === null) {
			if (shown.run?.missed === true) return t('missed');
			if (shown.run?.met !== true) return '';
			return t(shown.run.hurt ? 'kept' : 'goal');
		}
		return [t(shown.passed ? 'passed' : 'failed'), points].filter(Boolean).join('. ');
	});

	// Where the screen watches, each player's verdict on the microgame on screen, as the room gives it.
	const marks = $derived(
		playsOnScreen === 'watch' && shown !== null && 'i' in shown.moment
			? marksOf(onScreen, shown.moment.i)
			: {},
	);
	const markLine = $derived(
		Object.entries(marks)
			.map(([id, mark]) => t(mark === 1 ? 'mark.passed' : 'mark.failed', { name: nameOf(id) }))
			.join('. '),
	);

	// Everyone's points in the microgame that ended last, side by side by their faces, as the room
	// gives them, the player's own first from their private view.
	const extras = $derived.by((): Readonly<Record<string, number>> => {
		if (shown === null) return {};
		const ended = endedAt(onScreen, view, shown.moment);
		return ended === null ? {} : extrasOf(view, own, you, ended);
	});
	// Each one's points in the match, on their face, as the room's numbers add up: the blocks over,
	// and this one's as each result comes, the player's own first from their private view.
	const totals = $derived(totalsOf(view, own, you));
	const plus = (count: number): string => t('extra', { count });
	const totalLine = (id: string): string =>
		t('total.of', { name: nameOf(id), count: totals[id] ?? 0 });

	const extraWords = $derived(
		Object.fromEntries(Object.entries(extras).map(([id, count]) => [id, plus(count)] as const)),
	);
	const extrasLine = $derived(
		Object.entries(extras)
			.map(([id, count]) => t('extra.of', { name: nameOf(id), count, total: totals[id] ?? count }))
			.join('. '),
	);
	const score = $derived(view.mode === 'duo' ? view.pairScore : null);

	// Each of the player's own misses shakes the square, once: never with less motion asked for.
	const shake = $derived(
		shown !== null && shown.misses > 0 && 'i' in shown.moment
			? `${onScreen.block}:${shown.moment.i}:${shown.misses}`
			: null,
	);

	// The strip of hearts as a screen reader reads it, beside the stage: each one's, or the pair's,
	// or as a round of the Zapping, each one's tally; and each one's total.
	const heartLines = $derived.by((): string[] => {
		if (strip.mode === 'duo') {
			return [
				t('hearts.pair', { hearts: strip.hearts, max: strip.max }),
				t('pair.score', { score: view.pairScore }),
				...strip.players.map(totalLine),
			];
		}
		if (strip.mode === 'zapping') {
			return strip.rows.map((row) =>
				[
					t('tally.of', { name: nameOf(row.id), made: madeOf(row), count: row.verdicts.length }),
					totalLine(row.id),
				].join('. '),
			);
		}
		return strip.rows.map(({ id, hearts, out }) =>
			[
				out
					? t('hearts.out', { name: nameOf(id) })
					: t('hearts.of', { name: nameOf(id), hearts, max: strip.max }),
				totalLine(id),
			].join('. '),
		);
	});
</script>

<div class="play" {@attach loop}>
	<ActionStage
		label={plays === 'play' ? t('stage') : t('watchStage')}
		{clock}
		onInput={(input) => runner.input(input)}
		{shake}
		sideSize={(at, long) => ROW * stripRows(strip, at, long).lines}
	>
		{#snippet children(side)}
			<div class="panel"></div>
			{#if shown?.scene && shown.run && 'i' in shown.moment}
				{#key `${onScreen.block}:${shown.moment.i}`}
					<div class={['hold', shown.frozen && 'frozen']}>
						<Scene
							shown={{ ...shown, scene: shown.scene, run: shown.run }}
							{t}
							{side}
							{star}
							out={cast.out}
							{turners}
						/>
					</div>
				{/key}
			{/if}
			<!-- Drawn, not written (`data-words`), and read beside the stage: any text in it would be
			     part of its one button's. -->
			{#if now === null}
				<div class="status" aria-hidden="true"><p class="line" data-words={t('syncing')}></p></div>
			{:else if moment === 'before'}
				<div class="status" aria-hidden="true">
					<p class="news" data-words={newsLine}></p>
					<p class="count" data-words={seconds}></p>
					{#if round !== null}
						<p class="line" data-words={round}></p>
					{/if}
					{#if record !== null}
						<p class="line" data-words={record}></p>
					{/if}
					{#if fell !== null}
						<p class="line" data-words={fell}></p>
					{/if}
				</div>
			{:else if moment === 'after'}
				<div class="status" aria-hidden="true"><p class="line" data-words={t('waiting')}></p></div>
			{/if}
			{#if watchLine !== null && moment !== 'before'}
				<p class="banner" aria-hidden="true" data-words={watchLine}></p>
			{/if}
		{/snippet}
		{#snippet side(at, long)}
			<Hearts {strip} {at} {long} {marks} extras={extraWords} {totals} {plus} {score} {seatOf} />
		{/snippet}
	</ActionStage>
	<div class="said">
		{#if watchLine !== null}
			<p>{watchLine}</p>
		{/if}
		<ul class="hearts">
			{#each heartLines as line, k (k)}
				<li>{line}</li>
			{/each}
		</ul>
		<p aria-live="polite">{said}</p>
	</div>
</div>

<style>
	.play {
		position: relative;
		width: 100%;
		height: 100%;
		min-height: 0;
	}

	.panel {
		position: absolute;
		inset: 0;
		border-radius: var(--ui-radius-card);
		background: linear-gradient(rgb(var(--kit-top-rgb) / 60%), rgb(var(--kit-bottom-rgb) / 60%));
		box-shadow: inset 0 0 0 2px rgb(var(--kit-ink-rgb) / 30%);
	}

	.hold {
		position: absolute;
		inset: 0;
	}

	/* The change's instant: whatever the scene moves holds where it is, under a light veil, and goes
	   on from there. With less motion asked for, nothing moves to hold, and nothing veils it. */
	@media (prefers-reduced-motion: no-preference) {
		.frozen :global(*) {
			animation-play-state: paused !important;
		}

		.frozen::after {
			position: absolute;
			inset: 0;
			background: rgb(var(--ui-prop-cream-rgb) / 22%);
			content: '';
			pointer-events: none;
		}
	}

	.status {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-2);
		padding: var(--ui-space-4);
		text-align: center;
	}

	.status p {
		margin: 0;
	}

	/* The stage's words, drawn as a canvas would draw them: as no text of the button's. */
	[data-words]::before {
		content: attr(data-words);
	}

	.news {
		font: var(--ui-text-title);
	}

	.count {
		font: var(--ui-text-display);
		font-variant-numeric: tabular-nums;
	}

	.line {
		font: var(--ui-text-subheading);
	}

	.banner {
		position: absolute;
		inset: var(--ui-space-2) var(--ui-space-2) auto;
		margin: 0;
		padding: var(--ui-space-1) var(--ui-space-2);
		border-radius: var(--ui-radius-notice);
		background: rgb(var(--kit-ink-rgb) / 70%);
		color: var(--ui-prop-cream);
		font: var(--ui-text-small);
		text-align: center;
		pointer-events: none;
	}

	/* Heard, not seen: the stage draws it. */
	.said,
	.said .hearts {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.said {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
