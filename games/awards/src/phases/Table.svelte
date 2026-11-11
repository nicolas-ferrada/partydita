<script lang="ts">
	// The night's table, as the production client's: under confetti, "Tonight's table", then everyone
	// in the server's order, one row after another, each with its place, which is its position in
	// that order, and what the view says of their night; under it, where the app offers it, "Share",
	// with the night's best three and the award the server features; when the room goes back to the
	// lobby, by the phase's deadline; and, to the host who's seated, "Back to the lobby" now. It grows
	// with the column, as every list does.
	import { Enter, GameEnd } from '@partydita/game-kit';
	import { awardsFinish, type AwardsPhaseViews } from '@partydita/protocol';
	import Row from '../parts/Row.svelte';
	import type { Play } from '../play';
	import type { Screen } from '../screen';
	import { nightShared } from '../share';
	import { lineOf, marksOf, placesOf, ROW_DELAY_MS } from '../table';

	let {
		view,
		screen,
		play,
		sending,
	}: {
		view: AwardsPhaseViews['table'];
		screen: Screen;
		play: Play;
		/** "Back to the lobby" is on its way. */
		sending: boolean;
	} = $props();

	const standings = $derived(placesOf(view.table));
	const points = (count: number): string => play.t('points', { count });
</script>

<GameEnd
	kit={play.kit}
	clock={play.clock}
	deadline={screen.deadline}
	{standings}
	podium={false}
	trophy={false}
	headline={play.t('tableTitle')}
	seatOf={play.seatOf}
	nameOf={play.nameOf}
	labelOf={(id) => play.labelOf(id, { away: false })}
	{points}
	shared={() => nightShared(view, play)}
	hosting={screen.hosting}
	watching={screen.watching}
	disabled={!screen.live || sending}
	onback={() => play.send('finish', awardsFinish())}
>
	{#snippet row({ id, place })}
		{@const night = view.table[place - 1]}
		{#if night}
			<Enter delay={ROW_DELAY_MS * (place - 1)}>
				<Row
					t={play.t}
					{place}
					seat={play.seatOf(id)}
					left={{ id, name: play.nameOf(id) }}
					label={play.labelOf(id, { away: false })}
					name={play.nameOf(id)}
					line={lineOf(play.t, night)}
					points={points(night.points)}
					marks={marksOf(night, view.awards, play)}
				/>
			</Enter>
		{/if}
	{/snippet}
</GameEnd>
