<script lang="ts">
	// The bar at the foot of the plaza: Friends, which opens the ways into a room, or the room's
	// own panel in one; Play, a big square in its middle rising over it, which sits the player at
	// the table; and Profile, the player's avatar with their rank's ring, which opens "Your
	// profile". Friends and Play wait while the player may not play yet. The first time on the
	// device, a tip over Play says what it does, which screen readers hear with it. The plaza shows
	// through around it.
	import { Avatar, Icon, TipBubble, type I18n } from '@partydita/ui';

	let {
		i18n,
		player,
		canPlay,
		busy,
		tip,
		friendsOpen,
		profileOpen,
		onFriends,
		onPlay,
		onProfile,
	}: {
		i18n: I18n;
		/** The signed-in player, whose avatar Profile shows. */
		player: { readonly id: string; readonly name: string; readonly avatar: string | null };
		/** Whether the player may play now, which Friends and Play wait for. */
		canPlay: boolean;
		/** Whether the room Play asked for is on its way. */
		busy: boolean;
		/** Whether the first-time tip over Play shows. */
		tip: boolean;
		/** Whether Friends is open. */
		friendsOpen: boolean;
		/** Whether "Your profile" is open. */
		profileOpen: boolean;
		onFriends: () => void;
		onPlay: () => void;
		onProfile: () => void;
	} = $props();

	const id = $props.id();
</script>

<div class="dock">
	{#if tip}
		<div class="tip">
			<TipBubble id="{id}-tip" text={i18n.t('bar.playTip')} />
		</div>
	{/if}
	<div class="bar">
		<button
			type="button"
			class="tab"
			aria-haspopup="dialog"
			aria-expanded={friendsOpen}
			disabled={!canPlay}
			onclick={onFriends}
		>
			<span class="face"><Icon name="friends" /></span>
			{i18n.t('bar.friends')}
		</button>
		<button
			type="button"
			class="play"
			aria-describedby={tip ? `${id}-tip` : undefined}
			aria-busy={busy}
			disabled={!canPlay}
			onclick={onPlay}
		>
			<Icon name="play" filled />
			{i18n.t('bar.play')}
		</button>
		<button
			type="button"
			class="tab"
			aria-haspopup="dialog"
			aria-expanded={profileOpen}
			onclick={onProfile}
		>
			<span class="face">
				<Avatar id={player.id} nickname={player.name} avatar={player.avatar} size={30} />
			</span>
			{i18n.t('bar.profile')}
		</button>
	</div>
</div>

<style>
	/* The tip, over Play, and the bar, along the foot, no wider than a phone's on a wider screen.
	   Only the bar takes presses: around it, they go through to the plaza. */
	.dock {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		align-self: center;
		width: 100%;
		max-width: var(--ui-size-sheet-width);
		pointer-events: none;
	}

	/* Not on a screen too short for it beside the plaza, as a phone turned sideways or a page zoomed
	   in: it waits for a taller one, as it shows until the player first sits. */
	@media (max-height: 500px) {
		.tip {
			display: none;
		}
	}

	/* Three alike, Play in the middle. It keeps the room Play rises into over it, as the boards draw
	   Play: centered on the bar, 36 px taken off its top, so 26 px over it. */
	.bar {
		box-sizing: border-box;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: center;
		align-self: stretch;
		height: var(--ui-size-bar);
		margin-top: calc((var(--ui-size-play) + var(--ui-size-play-rise) - var(--ui-size-bar)) / 2);
		border-radius: var(--ui-radius-bar);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-2);
		pointer-events: auto;
	}

	/* Friends and Profile: a picture over a word, quieter than words until a mouse comes over. */
	.tab {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		min-width: 0;
		height: 100%;
		margin: 0;
		padding: 0 var(--ui-space-1);
		border: 0;
		border-radius: var(--ui-radius-bar);
		background: transparent;
		color: var(--ui-muted);
		font: var(--ui-text-tab);
		cursor: pointer;
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	/* As tall as the avatar, so that both words sit on one line. */
	.face {
		display: grid;
		place-items: center;
		height: var(--ui-size-chip);
	}

	/* Play: the primary's square, its icon over its word. */
	.play {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--ui-space-1);
		justify-self: center;
		width: var(--ui-size-play);
		height: var(--ui-size-play);
		margin: calc(-1 * var(--ui-size-play-rise)) 0 0;
		padding: 0;
		border: 0;
		border-radius: var(--ui-radius-play);
		background: var(--ui-primary);
		box-shadow: var(--ui-lift-2);
		color: var(--ui-ink);
		font: var(--ui-text-play);
		cursor: pointer;
		/* No double-tap zoom, so a tap plays at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.play :global(svg) {
		width: var(--ui-size-icon-large);
		height: var(--ui-size-icon-large);
	}

	/* A computer's Play is shorter than a phone's square: its icon goes beside its word, as wide as
	   they take. */
	:global([data-layout='computer']) .play {
		flex-direction: row;
		gap: var(--ui-space-2);
		width: auto;
		padding: 0 var(--ui-space-5);
	}

	@media (hover: hover) {
		.tab:hover:not(:disabled) {
			color: var(--ui-text);
		}

		.play:hover:not(:disabled) {
			filter: brightness(1.08);
		}
	}

	.tab:active:not(:disabled),
	.play:active:not(:disabled) {
		transform: scale(0.97);
	}

	.tab:disabled,
	.play:disabled {
		box-shadow: none;
		opacity: var(--ui-disabled);
		cursor: default;
	}

	.tab:focus,
	.play:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* Inside the bar, so that the ring shows whole on its tone. */
	.tab:focus {
		outline-offset: calc(-1 * var(--ui-size-ring));
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .tab:focus:not(:focus-visible),
	:global(html:not([data-gamepad])) .play:focus:not(:focus-visible) {
		outline: none;
	}
</style>
