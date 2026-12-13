<script lang="ts">
	// Every game's end, one game over for all: confetti; the podium, the best three who scored, rising
	// one after another, none where nobody did; the game's headline, as who won, and a line under it
	// where it has one, or, for a game that ended for too few players, game-kit's words saying so;
	// everyone ranked on a card, row after row, with their place, face, name, a line under it where
	// the game has one, what the game adds to the row, and points; the audience's top, where the room's
	// audience, as the frame over it tells, has anyone in it; what the game adds under them; "Share",
	// or what the game names it, where the app offers it, as the frame over it tells, and there's a
	// podium or a result of the game's own to share, but never for a game that ended early; the way
	// back to the lobby now, for whoever leads the room's flow, its host, or in a public room anyone
	// seated in it, where they have a seat in the game, since the room refuses it from one who only
	// watches; "Play again", for the same, where the app offers it, as the frame over it tells, but
	// never after a game that ended early, with why the room didn't take it under the actions, or that
	// it got no answer, with "Try again"; when the room goes back to the lobby by itself, by the
	// phase's deadline; and what the game's asks say. "Play again" is the screen's main action where
	// it shows, since it gets the group playing soonest, and the way back where it doesn't; "Share" is
	// everyone else's. Right after the actions, before when the room goes back, where the app shows
	// it, as the frame over it tells, its card that asks whether the player plays with their family,
	// compact and with no primary of its own, so that it never comes before "Play again" nor competes
	// with it; screen readers hear its question as it comes. The game hands it only its words, its
	// data and what it shows besides, as the words played.
	// On a phone, all of it one under the other, in the column that scrolls. On a computer, the same
	// pieces in two columns, as the design boards draw it, as tall as what they hold up to the phase's
	// whole height, in its middle where they're shorter: the headline over the podium at the left; the
	// ranking, the audience's top and what the game adds at the right, scrolling within their column
	// where they run past it; and the actions right under them, at the right, always in view. With
	// "Play again" among them, a phone gives it a row of its own under the rest, where a thumb is. The
	// family card goes on a line of its own under them, at the right on a computer.
	import type { ActionOutcome, ServerClock } from '@partydita/core';
	import { reachWhileScrolling } from '@partydita/ui';
	import type { Snippet } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { againNote, againUnder, showsAgain, type AgainNote } from './again';
	import AudienceTop from './AudienceTop.svelte';
	import Confetti from './Confetti.svelte';
	import type { GameSeat } from './context';
	import { secondsLeft } from './countdown';
	import { crowdUnder } from './crowd';
	import Enter from './Enter.svelte';
	import { familyUnder } from './family';
	import FamilyCard from './FamilyCard.svelte';
	import GameButton from './GameButton.svelte';
	import { ICONS } from './icons';
	import { ROW_DELAY_MS } from './motion';
	import Podium from './Podium.svelte';
	import { podiumOf } from './podium';
	import { pointsOf, type PointsFormat } from './points';
	import { leadSeated } from './reading';
	import RequestNote from './RequestNote.svelte';
	import ScoreRow from './ScoreRow.svelte';
	import { serverNow } from './serverNow.svelte';
	import { sharedPodium, shareUnder, type SharedResult } from './share';
	import type { Standing } from './standings';
	import type { KitTranslate } from './texts';
	import { wholeHeightUnder } from './wholeHeight';

	let {
		kit,
		clock,
		deadline,
		standings,
		early = false,
		headline,
		detail = null,
		seatOf,
		nameOf,
		labelOf,
		detailOf,
		points = (count) => pointsOf(kit, count),
		more,
		shared,
		shareLabel,
		leading,
		watching,
		disabled,
		onback,
		children,
		note,
	}: {
		kit: KitTranslate;
		clock: ServerClock;
		/** When the room goes back to the lobby, on the server's clock, or null. */
		deadline: number | null;
		/** Everyone ranked, as the server's totals stand: the podium is their best three who scored. */
		standings: readonly Standing[];
		/**
		 * The game ended for too few players: game-kit's words say so in place of its headline and the
		 * line under it, and it has no "Share", as the production client's.
		 */
		early?: boolean;
		/** Who won, or null for nothing. */
		headline: string | null;
		/** A line under the headline, as how a tie at the top was settled. */
		detail?: string | null;
		seatOf: (id: string) => GameSeat | undefined;
		/** Who `id` is, as the podium names them. */
		nameOf: (id: string) => string;
		/** Who `id` is, as the ranking names them, as with "(you)". */
		labelOf: (id: string) => string;
		/** A line under the name of `id` in the ranking, as how many they got right, or '' for none. */
		detailOf?: (id: string) => string;
		/** How the game words each total, where it does otherwise than game-kit. */
		points?: PointsFormat;
		/** What the game adds to one's row in the ranking, before their points, as the awards they took. */
		more?: Snippet<[standing: Standing]>;
		/**
		 * The game's own result to share, read as "Share" is pressed, where it shares more than its
		 * podium, as the night's table with the whole night.
		 */
		shared?: () => SharedResult;
		/** What "Share" says, where the game names what it shares, as "Share the night". */
		shareLabel?: string;
		/**
		 * The player leads the room's flow (`ScreenRoom.leading`): "Back to the lobby" is theirs, where
		 * they have a seat.
		 */
		leading: boolean;
		/** The player has no seat in the game, as the game reads it: "Back to the lobby" isn't theirs. */
		watching: boolean;
		/** "Back to the lobby" can't be pressed now, and neither can "Play again". */
		disabled: boolean;
		onback: () => void;
		/** What the game adds under the ranking, as what was played. */
		children?: Snippet;
		/** What the game's asks say, at the foot. */
		note?: Snippet;
	} = $props();

	const time = serverNow({ now: () => clock.now() });
	const seconds = $derived(secondsLeft(deadline, time.now));
	const crowd = crowdUnder();
	const audienceTop = $derived(crowd()?.top ?? []);
	const share = shareUnder();
	const sharing = $derived(share());

	const podium = $derived(podiumOf(standings));
	const title = $derived(early ? kit('kit.notEnough') : headline);
	const line = $derived(early ? null : detail);
	const back = $derived(leadSeated({ leading, watching }));
	const askAgain = againUnder();
	const ask = $derived(askAgain());
	const again = $derived(showsAgain({ offered: ask !== undefined, leading, watching, early }));
	// A "Play again" on its way, and what the last one said, until the next press.
	let asking = $state(false);
	let againSaid = $state.raw<AgainNote | undefined>(undefined);
	const playAgain = (send: () => Promise<ActionOutcome>): void => {
		asking = true;
		againSaid = undefined;
		void send().then((outcome) => {
			asking = false;
			againSaid = againNote(outcome);
		});
	};
	const shareable = $derived(
		sharing !== undefined && !early && (shared !== undefined || podium.length > 0),
	);
	// The app's family card, as the frame tells it, and whether it shows now: the app decides when.
	const askFamily = familyUnder();
	const family = $derived(askFamily());
	const familyNow = $derived(family === undefined ? undefined : fromStore(family));
	const familyShown = $derived(familyNow?.current === true);

	// The podium's best three, as it names them, read as "Share" is pressed.
	const podiumResult = (): SharedResult => ({
		podium: sharedPodium(standings, {
			nameOf,
			avatarOf: (id) => seatOf(id)?.avatar ?? null,
			points,
		}),
	});

	// The phase's whole height, up to which a computer lays the two columns out, for as long as it
	// shows.
	const askWholeHeight = wholeHeightUnder();
	$effect(() => askWholeHeight());
</script>

<div class="end">
	<Confetti />
	{#if podium.length > 0}
		<div class="stage">
			<Podium
				top={podium.map(({ id, total, place }) => ({
					id,
					name: nameOf(id),
					seat: seatOf(id),
					points: points(total),
					place,
				}))}
			/>
		</div>
	{/if}
	{#if title !== null}
		<p class={{ headline: true, top: podium.length === 0 }} role="status">{title}</p>
	{/if}
	{#if line !== null}
		<p class="detail">{line}</p>
	{/if}
	<!-- On a computer, a column of its own, which scrolls: where it does with nothing in it to press,
	     it takes the focus itself, for the keyboard and a controller to scroll it. -->
	<div class="side" {@attach reachWhileScrolling}>
		<ol class="rows">
			{#each standings as standing, i (standing.id)}
				<li>
					<Enter delay={ROW_DELAY_MS * i}>
						<ScoreRow
							place={standing.place}
							seat={seatOf(standing.id)}
							id={standing.id}
							left={{ id: standing.id, name: nameOf(standing.id) }}
							name={labelOf(standing.id)}
							detail={detailOf?.(standing.id) ?? ''}
							points={points(standing.total)}
						>
							{@render more?.(standing)}
						</ScoreRow>
					</Enter>
				</li>
			{/each}
		</ol>
		{#if audienceTop.length > 0}
			<div class="audience"><AudienceTop {kit} top={audienceTop} /></div>
		{/if}
		{@render children?.()}
	</div>
	{#if (shareable && sharing) || back || seconds !== null || familyShown}
		<div class="foot">
			{#if (shareable && sharing) || back}
				<div class="actions">
					{#if shareable && sharing}
						<GameButton
							look={back ? 'secondary' : 'primary'}
							icon={ICONS.share}
							onclick={() => sharing((shared ?? podiumResult)())}
						>
							{shareLabel ?? kit('share.share')}
						</GameButton>
					{/if}
					{#if back}
						<GameButton look={again ? 'secondary' : 'primary'} {disabled} onclick={onback}>
							{kit('kit.toLobby')}
						</GameButton>
					{/if}
					{#if again && ask}
						<div class="again">
							<GameButton disabled={disabled || asking} onclick={() => playAgain(ask)}>
								{kit('kit.again')}
							</GameButton>
						</div>
					{/if}
				</div>
			{/if}
			{#if againSaid}
				{@const said = againSaid}
				<div class="said">
					<RequestNote
						{kit}
						note={said}
						onRetry={() => {
							if (said.kind === 'unanswered') playAgain(said.retry);
						}}
					/>
				</div>
			{/if}
			{#if familyShown && family}
				{@const card = family}
				<div class="family">
					<FamilyCard {kit} onInvite={() => card.go()} onClose={() => card.close()} />
				</div>
			{/if}
			{#if seconds !== null}
				<p class="lobby">{kit('kit.lobbyIn', { seconds })}</p>
			{/if}
		</div>
	{/if}
	{#if note}
		<div class="asks">{@render note()}</div>
	{/if}
	{#if family}
		<!-- The family card's question, for screen readers, as the card comes: there before it. -->
		<p class="heard" role="status">{familyShown ? kit('family.title') : ''}</p>
	{/if}
</div>

<style>
	.end {
		position: relative;
		display: flex;
		flex-direction: column;
	}

	p {
		margin: 0;
	}

	.headline {
		margin-top: var(--ui-space-3);
		font: var(--ui-text-title);
		text-align: center;
	}

	/* With no podium over it, it opens the game's end. */
	.headline.top {
		margin-top: 0;
	}

	.detail {
		margin-top: var(--ui-space-1);
		color: var(--ui-muted);
		font: var(--ui-text-body);
		text-align: center;
	}

	/* A group of rows on a card, each apart from the next by a line, where every word reads at
	   4.5:1 whatever the sky behind. */
	.rows {
		margin: var(--ui-space-4) 0 0;
		padding: 0 var(--ui-space-4);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		list-style: none;
	}

	.rows > li {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: var(--ui-size-row);
		border-bottom: var(--ui-size-divider) solid var(--ui-raised);
	}

	.rows > li:last-child {
		border-bottom: 0;
	}

	.audience {
		margin-top: var(--ui-space-2);
	}

	/* Side by side in equal parts, the main action at the end, as wide as an action goes, and one
	   over the other where their least widths don't fit, as on a phone zoomed to 200%. */
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
		width: 100%;
		max-width: var(--kit-piece);
		margin: var(--ui-space-4) auto 0;
	}

	.actions > :global(*) {
		flex: 1 1 0;
	}

	/* On a phone, "Play again", the main action, takes a row of its own under the rest, where a
	   thumb is, rather than a third of one. */
	:global(html:not([data-layout='computer'])) .actions > .again {
		flex-basis: 100%;
	}

	/* Why the room didn't play it again, under the actions, as wide as they go. */
	.said {
		width: 100%;
		max-width: var(--kit-piece);
		margin: var(--ui-space-3) auto 0;
	}

	/* In the theme's words rather than its quieter ones: at the sky's foot, under a bubble, muted
	   words this small came to 4.3:1. */
	.lobby {
		margin-top: var(--ui-space-3);
		color: var(--ui-text);
		font: var(--ui-text-small);
		text-align: center;
	}

	/* The family card, right under the actions and why the room didn't take one, as wide as they go,
	   and before when the room goes back: on a phone whose end fills the screen, its top then still
	   shows at the screen's foot. */
	.family {
		width: 100%;
		max-width: var(--kit-piece);
		margin: var(--ui-space-3) auto 0;
	}

	/* Its question for screen readers alone: the card's heading shows it. */
	.heard {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Where the ranking's column takes the focus itself, ringed inside, since it cuts what goes past
	   its edges. */
	.side:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	:global(html:not([data-gamepad])) .side:focus:not(:focus-visible) {
		outline: none;
	}

	/* On a computer, in two columns, as tall as what they hold up to the phase's whole height, which
	   the frame gives it, as the design boards draw it: the headline and the line under it over the
	   podium, at the foot of what the column leaves it, at the left; the ranking at the right, as wide
	   as a card up to a little under half; the actions under them, at the right, with when the room
	   goes back at their left, and what the asks say under them. Taller than the phase's height, as the
	   podium on a short screen, it goes past it, and the frame scrolls it whole. */
	:global(html[data-layout='computer']) .end {
		display: grid;
		flex: 1 1 auto;
		min-height: 0;
		grid-template:
			'headline side' auto
			'detail side' auto
			'stage side' minmax(auto, 1fr)
			'foot foot' auto
			'asks asks' auto
			/ minmax(0, 1fr) min(var(--ui-size-card-width), 45%);
		column-gap: var(--ui-space-6);
	}

	:global(html[data-layout='computer']) .headline {
		grid-area: headline;
		margin-top: 0;
	}

	:global(html[data-layout='computer']) .detail {
		grid-area: detail;
	}

	:global(html[data-layout='computer']) .stage {
		grid-area: stage;
		align-self: end;
		margin-top: var(--ui-space-3);
	}

	/* As tall as the rows it spans, which what it holds makes taller up to the phase's height, and
	   past that scrolls within it, with a step of room inside for a ring, taken back outside, so that
	   the card keeps to its column. */
	:global(html[data-layout='computer']) .side {
		grid-area: side;
		min-height: 0;
		margin: calc(-1 * var(--ui-space-2));
		padding: var(--ui-space-2);
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	:global(html[data-layout='computer']) .rows {
		margin-top: 0;
	}

	:global(html[data-layout='computer']) .foot {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3) var(--ui-space-6);
		align-items: center;
		justify-content: flex-end;
		grid-area: foot;
		margin-top: var(--ui-space-4);
	}

	/* Each as wide as its words, the main action at the end. */
	:global(html[data-layout='computer']) .actions {
		justify-content: flex-end;
		width: auto;
		max-width: 100%;
		margin: 0;
	}

	:global(html[data-layout='computer']) .end .actions > :global(*) {
		flex: 0 1 auto;
		width: auto;
		margin-inline: 0;
	}

	:global(html[data-layout='computer']) .lobby {
		order: -1;
		margin: 0 auto 0 0;
	}

	/* Its own line under the actions, at the right, as wide as its words. */
	:global(html[data-layout='computer']) .said {
		order: 1;
		flex-basis: 100%;
		display: flex;
		justify-content: flex-end;
		max-width: 100%;
		margin: 0;
	}

	/* The family card's own line, last, at the right, in one row as wide as it needs where it fits. */
	:global(html[data-layout='computer']) .family {
		order: 2;
		flex-basis: 100%;
		display: flex;
		justify-content: flex-end;
		max-width: 100%;
		margin: 0;
	}

	:global(html[data-layout='computer']) .asks {
		grid-area: asks;
	}
</style>
