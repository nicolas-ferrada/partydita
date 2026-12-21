<script lang="ts">
	// The reveal: the album on screen, whose it is, and its steps one under the other as the server
	// paces them (`reveal.ts`), the newest one scrolled into view: a text shows, a drawing is drawn
	// again stroke by stroke, then stays. A description that rescued words lights them up, in it and
	// in the phrase drawn, with what they gave, and to whom: who described, and who drew where a
	// person did. A seated person gives one "me encanta" per album, which they may move, to another
	// person's step shown. The host's "Next" hurries the album on. The album's drawings are asked of
	// the room as it comes on screen, ahead of their steps, but those the player reported. A member
	// may report another person's drawing, and the host hide any, each asking first, over the game's
	// screen; one gone says so in its place. A round of the Zapping shows each album as one card, with
	// no owner, since its phrase is the deck's: the phrase with the drawing as it replays, then the
	// description.
	import { GameButton, lessMotion, serverNow } from '@partydita/game-kit';
	import {
		doodleLike,
		doodleNext,
		type DoodleChainPhaseViews,
		type DoodleStep,
	} from '@partydita/protocol';
	import { untrack } from 'svelte';
	import { likeable, likes } from '../likes';
	import { goneOf, hideable, reportable } from '../moderation';
	import StepCard from '../parts/StepCard.svelte';
	import type { Play } from '../play';
	import { drewByPerson, litIn, onScreenAt } from '../reveal';
	import type { Screen } from '../screen';

	let {
		view,
		screen,
		play,
		liking,
		hurrying,
		reported,
		hiding,
		acted,
		onreport,
		onhide,
	}: {
		view: DoodleChainPhaseViews['reveal'];
		screen: Screen;
		play: Play;
		/** A "me encanta" is on its way. */
		liking: boolean;
		/** The host's "Next" is on its way. */
		hurrying: boolean;
		/** The drawings the player reported, by blob id, gone from their screen. */
		reported: ReadonlySet<string>;
		/** The host's hiding of a drawing is on its way. */
		hiding: boolean;
		/** The step the player last reported or hid, whose control went with its drawing. */
		acted: { readonly album: number; readonly step: number } | null;
		/** Asks whether to report the drawing with blob id `drawing`, at `step` of `album`. */
		onreport: (drawing: string, album: number, step: number) => void;
		/** Asks whether to hide the drawing at `step` of `album`. */
		onhide: (album: number, step: number) => void;
	} = $props();

	const clock = serverNow(untrack(() => play.clock));

	const index = $derived(view.reveal.album);
	const album = $derived(view.albums[index] ?? []);
	const owner = $derived(view.seats[index]);
	const on = $derived(onScreenAt(album, view.reveal, view.pace, clock.now, view.zapping));
	const shown = $derived(album.slice(0, on.step + 1));
	const lit = $derived(litIn(album, on.step));
	const counts = $derived(view.likes[index] ?? []);
	const mine = $derived(screen.liked[String(index)]);
	const mayLike = $derived(likes(screen));

	// The album's drawings, asked for as it comes on screen, so that each is there as its step shows.
	$effect(() => {
		for (const step of album) {
			if (step.kind === 'drawing' && step.drawing !== null && !reported.has(step.drawing)) {
				void play.blobs.get(step.drawing);
			}
		}
	});

	// The newest step, scrolled into view as it comes.
	const newest = (step: HTMLElement): void => {
		step.scrollIntoView({ block: 'nearest', behavior: lessMotion() ? 'auto' : 'smooth' });
	};

	const nameOf = (step: DoodleStep | undefined): string =>
		step?.by == null ? play.t('reveal.game') : play.nameOf(step.by);

	/**
	 * What a description rescued, as a line: its points, to who drew and who described, or to who
	 * described alone where a bot drew, as the server scores them.
	 */
	const rescuedOf = (step: DoodleStep, at: number): string | null => {
		if (step.kind !== 'text' || step.link === null) return null;
		const drawing = album[at - 1];
		const { points } = step.link;
		const saw = nameOf(step);
		return drewByPerson(drawing, play.seatOf)
			? play.t('reveal.rescued', { points, drew: nameOf(drawing), saw })
			: play.t('reveal.rescuedBy', { points, saw });
	};

	const like = (step: number): void => {
		if (!screen.live || liking || mine === step) return;
		play.sound.play('tap');
		void play.send('like', doodleLike(index, step));
	};

	const next = (): void => {
		if (!screen.live || hurrying) return;
		play.sound.play('tap');
		void play.send('next', doodleNext(index, on.step));
	};
</script>

<div class="reveal">
	{#if !view.zapping}
		<p class="whose">
			{play.t('reveal.whose', { name: owner === undefined ? '' : play.nameOf(owner) })}
		</p>
	{/if}
	<ol class="steps">
		{#each shown as step, at (at)}
			<li {@attach at === on.step ? newest : undefined}>
				<StepCard
					{step}
					index={at}
					{play}
					live={screen.live}
					replay={at === on.step ? { since: on.since, ms: view.pace.drawing } : null}
					lit={lit.get(at)}
					rescued={rescuedOf(step, at)}
					like={{
						count: counts[at] ?? 0,
						mine: mine === at,
						may: mayLike && likeable(step, screen.you, play.seatOf),
						disabled: !screen.live || liking,
						onlike: () => like(at),
					}}
					gone={goneOf(step, reported)}
					moderate={{
						report: reportable(step, screen, play.seatOf)
							? () => onreport(step.drawing, index, at)
							: null,
						hide: hideable(step, screen.hosting) ? () => onhide(index, at) : null,
						hiding,
					}}
					focus={acted?.album === index && acted.step === at}
					deck={view.zapping && at === 0}
				/>
			</li>
		{/each}
	</ol>
	{#if screen.hosting}
		<div class="next">
			<GameButton look="secondary" disabled={!screen.live || hurrying} onclick={next}>
				{play.t('reveal.next')}
			</GameButton>
		</div>
	{/if}
</div>

<style>
	.reveal {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		width: 100%;
		max-width: var(--kit-piece);
		margin-inline: auto;
	}

	.whose {
		margin: 0;
		color: var(--ui-text);
		font: var(--ui-text-subheading);
		text-align: center;
	}

	.steps {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.steps li {
		scroll-margin-block: var(--ui-space-4);
	}
</style>
