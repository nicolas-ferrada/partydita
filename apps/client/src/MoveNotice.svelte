<script lang="ts">
	// The notice that the public room is taking its people to a fuller one: how many are there, the
	// seconds left on the server's clock, and "Stay", which keeps the player in this room. It never
	// takes the focus: Tab and the d-pad reach "Stay" as any other button. Screen readers hear its
	// words once, as it comes: its seconds are a timer, which they read only when they reach it.
	import type { ServerClock } from '@partydita/core';
	import { secondsLeft } from '@partydita/game-kit/countdown';
	import { serverNow } from '@partydita/game-kit/serverNow';
	import type { RoomMove } from '@partydita/protocol';
	import { Notice, type I18n } from '@partydita/ui';
	import { moveText } from './publicMove';

	let {
		i18n,
		move,
		clock,
		onStay,
	}: {
		i18n: I18n;
		/** The move on its way, as the room's view has it. */
		move: RoomMove;
		/** The server's clock, which the seconds count on. */
		clock: ServerClock;
		/** "Stay": tells the room the player stays. */
		onStay: () => void;
	} = $props();

	const time = serverNow({ now: () => clock.now() });
	const seconds = $derived(secondsLeft(move.until, time.now));
</script>

<Notice
	icon="friends"
	title={moveText(i18n.t, move.people)}
	line={seconds === null ? undefined : i18n.t('room.publicMoveIn', { seconds })}
	counting
	action={{ label: i18n.t('room.stay'), onPress: onStay }}
/>
