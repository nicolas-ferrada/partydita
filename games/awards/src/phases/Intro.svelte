<script lang="ts">
	// The ceremony's title card, as the production client's: the trophy in gold, beating once as it
	// shows; "Tonight's Awards!"; how many games the night played and for how long, from the view's
	// count and its start to now on the server's clock; and, where the ceremony has no award, that
	// there are none this time, before the night's table.
	import { Icon, ICONS, Pop, serverNow } from '@partydita/game-kit';
	import type { AwardsPhaseViews } from '@partydita/protocol';
	import { nightLength, nightSummary } from '../night';
	import type { Play } from '../play';

	let { view, play }: { view: AwardsPhaseViews['intro']; play: Play } = $props();

	const time = serverNow({ now: () => play.clock.now() });
	const summary = $derived(nightSummary(play.t, view.played, nightLength(view.since, time.now)));
</script>

<div class="intro">
	<div class="trophy">
		<Pop trigger="intro" to={1.3}>
			<Icon icon={ICONS.trophy} size={88} />
		</Pop>
	</div>
	<h3 class="title">{play.t('introTitle')}</h3>
	<p class="summary">{summary}</p>
	{#if view.total === 0}
		<p class="none">{play.t('introNone')}</p>
	{/if}
</div>

<style>
	/* The production client's sizes: 24 over the trophy, 88 px, 12 to the title, 30/900, 6 to the
	   line under it, and 16 to the line that says there are none. */
	.intro {
		padding-top: 24px;
		text-align: center;
	}

	.trophy {
		display: flex;
		justify-content: center;
		color: var(--kit-yellow);
	}

	.title {
		margin: 12px 0 0;
		font-size: 30px;
		font-weight: 900;
		line-height: 1.2;
	}

	p {
		margin: 0;
	}

	.summary {
		margin-top: 6px;
		color: rgb(255 255 255 / 70%);
	}

	.none {
		margin-top: 16px;
		font-size: 16px;
		font-weight: 700;
	}
</style>
