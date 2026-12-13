<script lang="ts">
	// The card that offers a player alone in the Activity's room a public room meanwhile, bigger than
	// a notice, among the notices: a globe in its disc beside the question, and under it the nickname
	// they'd play under with "Change", which opens the account screen, since going shows it to people
	// from other servers; a round close at the end of the two; and "Go to a public room", busy while
	// one is looked for, with why none came under it. It never takes the focus: Tab and the d-pad
	// reach its buttons as any other. On a phone, as wide as the screen leaves it; on a computer, in
	// the middle, as wide as a notice.
	import { Button, Icon, IconButton, type I18n } from '@partydita/ui';
	import type { OfferState } from './publicOffer';

	let {
		i18n,
		offer,
		name,
		onGo,
		onChange,
		onClose,
	}: {
		i18n: I18n;
		/** Where the offer stands, while it shows. */
		offer: Exclude<OfferState, { readonly kind: 'hidden' }>;
		/** The nickname the player would play under. */
		name: string;
		/** "Go to a public room". */
		onGo: () => void;
		/** "Change": opens where the nickname is changed. */
		onChange: () => void;
		/** The close: puts the card away. */
		onClose: () => void;
	} = $props();

	const id = $props.id();
</script>

<section class="offer" aria-labelledby="{id}-title">
	<div class="head">
		<span class="mark"><Icon name="globe" /></span>
		<div class="words">
			<h2 id="{id}-title">{i18n.t('activity.offerTitle')}</h2>
			<p class="as">
				<span id="{id}-as">{i18n.t('activity.offerAs', { name })}</span>
				<Button variant="link" small describedby="{id}-as" onclick={onChange}>
					{i18n.t('activity.offerChange')}
				</Button>
			</p>
		</div>
		<IconButton icon="close" label={i18n.t('activity.offerClose')} onclick={onClose} />
	</div>
	<span class="go">
		<Button wide busy={offer.kind === 'finding'} describedby="{id}-as" onclick={onGo}>
			{i18n.t('activity.offerGo')}
		</Button>
	</span>
	{#if offer.kind === 'failed'}
		<p class="failure" role="alert">{i18n.t(offer.failure)}</p>
	{/if}
</section>

<style>
	/* On the sheet's tone, lifted over what it shows over, as a notice is, one piece under the
	   other. */
	.offer {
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

	:global([data-layout='computer']) .offer {
		max-width: var(--ui-size-notice-width);
	}

	/* The globe, the question with the nickname under it, and the close at the line's end, in line
	   with the nickname's "Change" too, so that the d-pad goes from one to the other. */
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

	.words {
		flex: 1;
		min-width: 0;
	}

	h2 {
		margin: 0;
		font: var(--ui-text-subheading);
		overflow-wrap: anywhere;
	}

	/* The nickname, and "Change" after it, on the same line where they fit. */
	.as {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 var(--ui-space-2);
		margin: 0;
		color: var(--ui-muted);
		font: var(--ui-text-small);
		overflow-wrap: anywhere;
	}

	.go {
		display: flex;
	}

	.failure {
		margin: 0;
		font: var(--ui-text-small);
	}

	/* On a screen too short for the whole card, as zoomed in on a computer, it's one row where it
	   fits: the globe, the question and the nickname, "Go to a public room", and the close at the
	   row's end, where a close is looked for, though Tab still meets it first, as on the whole card.
	   Where they don't fit, "Go to a public room" and the close go under the rest. The page's root
	   says how short it lays out, as a media query can't where the interface draws bigger than the
	   screen's own size. */
	:global(html[data-short~='700']) .offer {
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-3);
		padding: var(--ui-space-2) var(--ui-space-2) var(--ui-space-2) var(--ui-space-3);
	}

	:global(html[data-short~='700']) .head {
		display: contents;
	}

	:global(html[data-short~='700']) .words {
		flex: 1 1 10em;
	}

	:global(html[data-short~='700']) .go {
		flex: 1 1 auto;
	}

	:global(html[data-short~='700']) .head > :global(button) {
		order: 1;
	}

	:global(html[data-short~='700']) .failure {
		flex-basis: 100%;
		order: 2;
	}
</style>
