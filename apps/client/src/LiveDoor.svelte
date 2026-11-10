<script lang="ts">
	// The door of a room where someone streams, in the room's panel, to a newcomer: a camera, who
	// streams, what of the player may show on their stream, "Join" and "Go back". It takes the focus
	// on itself as it shows, not on "Join", so that a press meant for something else never joins,
	// and a screen reader reads its title as it does: a finger, a mouse, Tab or a controller's d-pad
	// reaches each button.
	import { PALETTE } from '@partydita/game-kit/palette';
	import { Button, type I18n } from '@partydita/ui';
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

	// videocam, from Material Icons' round set (https://fonts.google.com/icons), as the production
	// client draws it: the @material-design-icons/svg package, version 0.14.15, under its license in
	// profile/material-icons-license.txt. A 24-unit square, filled.
	const CAMERA =
		'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l2.29 2.29c.63.63 1.71.18 1.71-.71V8.91c0-.89-1.08-1.34-1.71-.71L17 10.5z';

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
		<svg class="camera" viewBox="0 0 24 24" aria-hidden="true">
			<path d={CAMERA} fill={PALETTE.pink} />
		</svg>
		<h3 id="{id}-title">{sayStreamers(i18n, streamers)}</h3>
	</div>
	<p id="{id}-body">{i18n.t('door.body')}</p>
	<div class="choices">
		<Button describedby="{id}-body" onclick={onJoin}>{i18n.t('door.join')}</Button>
		<Button quiet onclick={onBack}>{i18n.t('door.back')}</Button>
	</div>
</section>

<style>
	/* Under the panel's first line, in its ink, centered as the production client's door is. The
	   camera goes beside who streams rather than over it, so that the panel stays short enough to
	   keep its buttons on a phone turned sideways. */
	.door {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 6px;
		margin-top: 8px;
		padding: 0 6px 4px 0;
		text-align: center;
	}

	/* It takes the focus only so that Tab starts from it and a screen reader reads it: no ring. */
	.door:focus {
		outline: none;
	}

	/* The camera and who streams flow as one line of text, so that a title that wraps keeps the
	   camera at its start rather than apart at the panel's edge. */
	.head {
		margin: 0;
	}

	.camera {
		width: 32px;
		height: 32px;
		margin-right: 8px;
		vertical-align: middle;
	}

	h3 {
		display: inline;
		margin: 0;
		font-size: 1.25rem;
		font-weight: 800;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	p {
		max-width: 26em;
		margin: 0;
		font-size: 0.9375rem;
		opacity: 0.85;
	}

	.choices {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
		margin-top: 4px;
	}
</style>
