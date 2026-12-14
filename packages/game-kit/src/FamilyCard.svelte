<script lang="ts">
	// The card that asks a player in a public room whether they play with their family, as the app
	// offers it on a game's end, after the end's actions (`family.ts`): people in their disc, the
	// question, "Invite your family" with the share's icon, and a round close, "Not now", at the end.
	// Compact, so that it never crowds the actions over it: one row where it fits, as on a computer,
	// and where it doesn't, as on a phone, the button and the close on a row of their own under the
	// question, the button as wide as that row leaves it. Its button is the secondary, since "Play
	// again" over it is the screen's one main action. On the ranking's surface, as part of the end.
	// It never takes the focus: Tab and the d-pad reach its buttons after the end's actions.
	import GameButton from './GameButton.svelte';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';
	import { ICONS } from './icons';
	import type { KitTranslate } from './texts';

	let {
		kit,
		onInvite,
		onClose,
	}: {
		kit: KitTranslate;
		/** "Invite your family": called straight from the press, which a browser needs to share. */
		onInvite: () => void;
		/** The close: puts the card away. */
		onClose: () => void;
	} = $props();

	const id = $props.id();
</script>

<section class="card" aria-labelledby="{id}-title">
	<span class="mark"><Icon icon={ICONS.groups} /></span>
	<h2 id="{id}-title">{kit('family.title')}</h2>
	<span class="do">
		<span class="go">
			<GameButton look="secondary" icon={ICONS.share} onclick={onInvite}>
				{kit('family.invite')}
			</GameButton>
		</span>
		<IconButton icon={ICONS.close} label={kit('family.close')} onclick={onClose} />
	</span>
</section>

<style>
	/* A group on a card, as the ranking's, where every word reads at 4.5:1 whatever the sky behind:
	   the people and the question first, then the button and the close, which wrap together onto a
	   row of their own where the question leaves them too little, never the close alone. */
	.card {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-3);
		padding: var(--ui-space-2) var(--ui-space-2) var(--ui-space-2) var(--ui-space-3);
		border-radius: var(--ui-radius-group);
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-notice-mark);
		height: var(--ui-size-notice-mark);
		border-radius: 50%;
		background: var(--ui-raised);
	}

	h2 {
		flex: 1 1 auto;
		min-width: 0;
		margin: 0;
		font: var(--ui-text-subheading);
		overflow-wrap: anywhere;
	}

	.do {
		display: flex;
		flex: 1 1 auto;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.go {
		display: flex;
		flex: 1 1 auto;
	}
</style>
