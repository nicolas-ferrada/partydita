<script lang="ts">
	// The notice, in a public room the player came to from the Activity's room, that someone opened
	// the Activity since: the seconds left before they go back to its room, and "Stay", which keeps
	// them here. It never takes the focus: Tab and the d-pad reach "Stay" as any other button. Screen
	// readers hear its words once, as it comes: its seconds are a timer, which they read only when
	// they reach it.
	import { secondsLeft } from '@partydita/game-kit/countdown';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import { Notice, type I18n } from '@partydita/ui';

	let {
		i18n,
		until,
		now,
		onStay,
	}: {
		i18n: I18n;
		/** When the player goes back, on the clock `now` reads. */
		until: number;
		/** The clock the seconds count on: the page's own, since the server doesn't decide this one. */
		now: () => number;
		/** "Stay": the player stays in this room. */
		onStay: () => void;
	} = $props();

	// A countdown's reading of a clock: the page's, here.
	const time = serverNow({ now: () => now() });
	const seconds = $derived(secondsLeft(until, time.now));
</script>

<Notice
	icon="friends"
	title={i18n.t('activity.returnTitle')}
	line={seconds === null ? undefined : i18n.t('activity.returnIn', { seconds })}
	counting
	action={{ label: i18n.t('room.stay'), onPress: onStay }}
/>
