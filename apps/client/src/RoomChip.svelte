<script lang="ts">
	// The room's chip, at the top of the plaza while the player is in a room, which opens Friends:
	// the online dot while the room has them, and "Room KMRT · 4", its code and how many are in it,
	// or its code alone until the room says. On a computer, the faces of the first few in the room
	// stand between its code and how many, in the dot's place between them. And beside it on a
	// computer, where the player may invite friends, Invite, which does what the room's panel's does,
	// the platform's own way. On the surface tone, lifted, a finger's height, as what floats over the
	// plaza. A phone draws the same chips and words, and leaves the faces and Invite out (`data-layout`),
	// and is given no faces to draw (`chipCrowd`).
	import { Avatar, Icon, type I18n } from '@partydita/ui';
	import { SIZE } from '@partydita/ui/theme';
	import type { ChipCrowd } from './roomChip';

	let {
		i18n,
		code,
		crowd,
		online,
		open,
		onclick,
		onInvite,
	}: {
		i18n: I18n;
		/** The room's code. */
		code: string;
		/** Who's in the room, once the room has said: with no faces on a phone. */
		crowd: ChipCrowd | undefined;
		/** Whether the room has the player now, rather than getting them in or back. */
		online: boolean;
		/** Whether Friends is open. */
		open: boolean;
		onclick: () => void;
		/**
		 * Invites friends to the room, straight from the press: left out where the platform can't, or
		 * the player may not.
		 */
		onInvite?: (() => void) | undefined;
	} = $props();

	// The dot between the code and the count, as a phone writes it, its spaces kept: Svelte trims
	// them off the ends of an element's text.
	const between = ' · ';
</script>

<!-- Its words one line on a phone, its dot as written between the code and the count; on a computer,
     the faces in its place, which screen readers skip, as they still hear the dot. -->
<button type="button" class="chip" aria-haspopup="dialog" aria-expanded={open} {onclick}>
	{#if online}<span class="dot"></span>{/if}
	<span class="words"
		>{i18n.t('bar.room', { code })}{#if crowd}<span class="between">{between}</span><span
				class="faces"
				aria-hidden="true"
				>{#each crowd.faces as face (face.id)}<span class="face"
						><Avatar
							id={face.id}
							nickname={face.name}
							avatar={face.avatar}
							size={SIZE.floatFace}
						/></span
					>{/each}</span
			><span class="count">{crowd.count}</span>{/if}</span
	>
</button>
{#if onInvite}
	<button type="button" class="chip invite" onclick={onInvite}>
		<Icon name="share" small />
		{i18n.t('room.invite')}
	</button>
{/if}

<style>
	.chip {
		box-sizing: border-box;
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: var(--ui-space-2);
		height: var(--ui-size-float);
		margin: 0;
		padding: 0 var(--ui-space-4);
		border: 0;
		border-radius: var(--ui-radius-float);
		background: var(--ui-surface);
		box-shadow: var(--ui-lift-1);
		color: var(--ui-text);
		font: var(--ui-text-label);
		white-space: nowrap;
		cursor: pointer;
		/* No double-tap zoom, so a tap opens it at once. */
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
	}

	.dot {
		flex: none;
		width: var(--ui-size-dot);
		height: var(--ui-size-dot);
		border-radius: 50%;
		background: var(--ui-success);
	}

	/* The faces, and Invite, a computer's alone. */
	.faces,
	.invite {
		display: none;
	}

	/* On a computer, the code, the faces and the count in a row, the count quieter, and the dot
	   between them heard but unseen. */
	:global([data-layout='computer']) .words {
		display: flex;
		align-items: center;
		gap: var(--ui-space-2);
	}

	:global([data-layout='computer']) .between {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}

	:global([data-layout='computer']) .faces {
		display: flex;
	}

	:global([data-layout='computer']) .count {
		color: var(--ui-muted);
	}

	/* Each face over the one before it, ringed in the chip's own tone, so that each shows whole as
	   the founder's boards draw it. */
	.face {
		display: flex;
		border-radius: 50%;
		box-shadow: 0 0 0 var(--ui-size-edge) var(--ui-surface);
	}

	.face + .face {
		margin-left: calc(-1 * var(--ui-space-2));
	}

	:global([data-layout='computer']) .invite {
		display: inline-flex;
	}

	/* Invite's icon muted, as every icon of the chrome, and in the text's color under a mouse, which
	   nothing depends on, as a round button's. */
	.invite :global(svg) {
		color: var(--ui-muted);
	}

	@media (hover: hover) {
		.invite:hover :global(svg) {
			color: var(--ui-text);
		}
	}

	.chip:active {
		transform: scale(0.97);
	}

	.chip:focus {
		outline: var(--ui-size-ring) solid var(--ui-ring);
		outline-offset: var(--ui-size-ring-offset);
	}

	/* A click or a tap shows no ring, and the keyboard and a gamepad do (ui's Button.svelte says
	   how). */
	:global(html:not([data-gamepad])) .chip:focus:not(:focus-visible) {
		outline: none;
	}
</style>
