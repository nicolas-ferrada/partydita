<script lang="ts">
	// The door of a room where someone streams, in the room's panel, to a newcomer: a video camera in
	// a disc, in the live chip's tone, beside who streams; what of the player may show on their
	// stream; then "Go back" and "Join", the primary, side by side. It takes the focus on itself as it
	// shows, not on "Join", so that a press meant for something else never joins, and a screen reader
	// reads its title as it does: a finger, a mouse, Tab or a controller's d-pad reaches each button.
	import { Button, Icon, type I18n } from '@partydita/ui';
	import { sayStreamers } from './liveDoor';

	let {
		i18n,
		streamers,
		onJoin,
		onBack,
	}: {
		i18n: I18n;
		/** Who streams, as the room names them. */
		streamers: readonly string[];
		/** "Join": the player says yes, and comes in. */
		onJoin: () => void;
		/** "Go back": the player leaves, back in their own plaza. */
		onBack: () => void;
	} = $props();

	const id = $props.id();

	const focus = (door: HTMLElement) => door.focus({ preventScroll: true });

	// Behind a cover, as the maintenance screen whose "Try again" opened the room again, nothing in
	// the room's panel can take the focus: the notice takes it once the cover goes.
	const focusOnShow = (door: HTMLElement) => {
		const cover = door.closest('[inert]');
		if (cover === null) return focus(door);
		const lifted = new MutationObserver(() => {
			if (door.closest('[inert]') !== null) return;
			lifted.disconnect();
			focus(door);
		});
		lifted.observe(cover, { attributes: true, attributeFilter: ['inert'] });
		return () => lifted.disconnect();
	};
</script>

<section
	class="door"
	tabindex="-1"
	aria-labelledby="{id}-title"
	aria-describedby="{id}-body"
	{@attach focusOnShow}
>
	<div class="head">
		<span class="camera"><Icon name="camera" /></span>
		<h3 id="{id}-title">{sayStreamers(i18n, streamers)}</h3>
	</div>
	<p id="{id}-body">{i18n.t('door.body')}</p>
	<!-- "Go back" first, as a question's safe choice comes before its action. -->
	<div class="choices">
		<Button variant="secondary" onclick={onBack}>{i18n.t('door.back')}</Button>
		<Button describedby="{id}-body" onclick={onJoin}>{i18n.t('door.join')}</Button>
	</div>
</section>

<style>
	.door {
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-4);
	}

	/* It takes the focus only so that Tab starts from it and a screen reader reads it: no ring. */
	.door:focus {
		outline: none;
	}

	/* The camera beside who streams, rather than over it, so that the panel stays short enough to
	   keep its buttons in view on a phone turned sideways. */
	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	/* In a disc of the surface's tone, in the live chip's. */
	.camera {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-surface);
		color: var(--ui-danger);
	}

	h3 {
		margin: 0;
		font: var(--ui-text-heading);
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
		font: var(--ui-text-body);
	}

	/* Side by side, each half the line, and one under the other where they don't fit. */
	.choices {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
	}

	.choices > :global(button) {
		flex: 1 1 8em;
	}
</style>
