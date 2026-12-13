<script lang="ts">
	// The card that asks a player in a public room whether they play with their family, bigger than
	// a notice, among the notices: people in their disc beside the question, a round close at its
	// end, and "Invite your family" under them, with the share's icon, as wide as the card. It never
	// takes the focus: Tab and the d-pad reach its buttons as any other. On a phone, as wide as the
	// screen leaves it; on a computer, in the middle, as wide as a notice.
	import { Button, Icon, IconButton, type I18n } from '@partydita/ui';

	let {
		i18n,
		onInvite,
		onClose,
	}: {
		i18n: I18n;
		/** "Invite your family": called straight from the press, which a browser needs to share. */
		onInvite: () => void;
		/** The close: puts the card away. */
		onClose: () => void;
	} = $props();

	const id = $props.id();
</script>

<section class="family" aria-labelledby="{id}-title">
	<div class="head">
		<span class="mark"><Icon name="friends" /></span>
		<h2 id="{id}-title">{i18n.t('family.title')}</h2>
		<IconButton icon="close" label={i18n.t('family.close')} onclick={onClose} />
	</div>
	<span class="go">
		<Button wide icon="share" onclick={onInvite}>{i18n.t('family.invite')}</Button>
	</span>
</section>

<style>
	/* On the sheet's tone, lifted over what it shows over, as a notice is, one piece under the
	   other. */
	.family {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: var(--ui-space-3);
		width: 100%;
		margin: var(--ui-space-2) auto 0;
		padding: var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-sheet);
		color: var(--ui-text);
		box-shadow: var(--ui-lift-2);
	}

	:global([data-layout='computer']) .family {
		max-width: var(--ui-size-notice-width);
	}

	/* The people, the question and the close at the line's end. */
	.head {
		display: flex;
		align-items: center;
		gap: var(--ui-space-3);
	}

	.mark {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-notice-mark);
		height: var(--ui-size-notice-mark);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-text);
	}

	h2 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font: var(--ui-text-subheading);
		overflow-wrap: anywhere;
	}

	.go {
		display: flex;
	}

	/* On a screen too short for the whole card, as zoomed in on a computer, it's one row where it
	   fits: the people, the question, "Invite your family", and the close at the row's end, where a
	   close is looked for, though Tab still meets it first, as on the whole card. Where they don't
	   fit, "Invite your family" and the close go under the rest. The page's root says how short it
	   lays out, as a media query can't where the interface draws bigger than the screen's own size. */
	:global(html[data-short~='700']) .family {
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-3);
		padding: var(--ui-space-2) var(--ui-space-2) var(--ui-space-2) var(--ui-space-3);
	}

	:global(html[data-short~='700']) .head {
		display: contents;
	}

	:global(html[data-short~='700']) h2 {
		flex: 1 1 10em;
	}

	:global(html[data-short~='700']) .go {
		flex: 1 1 auto;
	}

	:global(html[data-short~='700']) .head > :global(button) {
		order: 1;
	}
</style>
