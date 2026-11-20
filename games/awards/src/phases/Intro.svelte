<script lang="ts">
	// The ceremony's title card, as the production client's, in the middle of the place: the trophy in
	// a disc, beating once as it shows; "Tonight's Awards!"; how many games the night played and for
	// how long, from the view's count and its start to now on the server's clock; and, where the
	// ceremony has no award, that there are none this time, before the night's table. Where the place
	// is shorter than the card, it scrolls on its own, or on a computer, where the frame puts the card
	// in the middle of the height with what's under it, the frame scrolls them.
	import { Icon, ICONS, Pop, reachWhileScrolling, serverNow } from '@partydita/game-kit';
	import type { AwardsPhaseViews } from '@partydita/protocol';
	import { nightLength, nightSummary } from '../night';
	import type { Play } from '../play';

	let { view, play }: { view: AwardsPhaseViews['intro']; play: Play } = $props();

	const time = serverNow({ now: () => play.clock.now() });
	const summary = $derived(nightSummary(play.t, view.played, nightLength(view.since, time.now)));
</script>

<div class="intro" {@attach reachWhileScrolling}>
	<div class="card">
		<div class="trophy">
			<Pop trigger="intro" to={1.3}>
				<span class="disc"><Icon icon={ICONS.trophy} size={64} /></span>
			</Pop>
		</div>
		<h3 class="title">{play.t('introTitle')}</h3>
		<p class="summary">{summary}</p>
		{#if view.total === 0}
			<p class="none">{play.t('introNone')}</p>
		{/if}
	</div>
</div>

<style>
	/* The phase's whole height, the card in its middle, scrolling where it's taller: on a computer,
	   as tall as the card, which the frame puts in the middle (Frame's fill 'middle'). */
	.intro {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	.card {
		margin: auto 0;
		padding: var(--ui-space-5) 0;
		text-align: center;
	}

	/* The trophy in the awards' lilac, in a ring of the card's tone, as their card is drawn. */
	.trophy {
		display: flex;
		justify-content: center;
	}

	.disc {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 128px;
		height: 128px;
		margin: var(--ui-space-3);
		border-radius: 50%;
		background: var(--ui-accent-lilac);
		box-shadow: 0 0 0 var(--ui-space-3) var(--ui-surface);
		color: var(--ui-ink);
	}

	.title {
		margin: var(--ui-space-4) 0 0;
		font-size: 30px;
		font-weight: 700;
		line-height: 1.2;
	}

	p {
		margin: 0;
	}

	.summary {
		margin-top: var(--ui-space-2);
		color: var(--ui-muted);
		font: var(--ui-text-body);
	}

	.none {
		margin-top: var(--ui-space-4);
		font: var(--ui-text-subheading);
	}
</style>
