<script lang="ts">
	// The night's standing, on a card, as the table's lobby and the room's panel show it between
	// games (nightStanding.ts): the trophy in a disc, since the crown is the host's; who leads the
	// night's points and by how much, or who are tied at the top; under it, muted, the night's name
	// and how many games are left to the final, or that it's next; and while the final is next, or on,
	// its mark at the card's end, in the primary's yellow, "Final · ×2", which screen readers hear in
	// full. Nothing in it is secret, so it shows in streamer mode too. A status, so that screen readers
	// hear it change as a game ends.
	import { Chip, Icon, type I18n } from '@partydita/ui';
	import { sayStanding, type NightStanding } from './nightStanding';

	let { i18n, standing }: { i18n: Pick<I18n, 't'>; standing: NightStanding } = $props();

	const words = $derived(sayStanding(i18n, standing));
	const title = $derived(i18n.t('night.title'));
	// Before anyone scored, as the final comes first, the night's name heads it alone.
	const lead = $derived(words.lead || title);
	const under = $derived(
		(words.lead ? [title, words.final] : [words.final]).filter(Boolean).join(' · '),
	);
</script>

<div class="night" role="status">
	<span class="disc"><Icon name="trophy" /></span>
	<p class="words">
		<span class="lead">{lead}</span>
		{#if under}
			<span class="under">{under}</span>
		{/if}
	</p>
	{#if standing.final?.kind === 'now'}
		<Chip text={i18n.t('night.final')} label={i18n.t('night.finalLabel')} primary />
	{/if}
</div>

<style>
	/* On a card, as the host's pick waits on one: the disc, the words taking the rest, and the final's
	   mark at the end, under them where they leave it no room. */
	.night {
		box-sizing: border-box;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ui-space-2) var(--ui-space-3);
		width: 100%;
		padding: var(--ui-space-3) var(--ui-space-4);
		border-radius: var(--ui-radius-card);
		background: var(--ui-surface);
		color: var(--ui-text);
	}

	.disc {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--ui-size-round);
		height: var(--ui-size-round);
		border-radius: 50%;
		background: var(--ui-raised);
		color: var(--ui-primary);
	}

	.words {
		flex: 1 1 10rem;
		min-width: 0;
		margin: 0;
	}

	.lead,
	.under {
		display: block;
	}

	.lead {
		font: var(--ui-text-subheading);
	}

	.under {
		color: var(--ui-muted);
		font: var(--ui-text-small);
	}

	/* On a short page, as a phone turned sideways, slimmer, so that the lobby under it keeps its
	   game's name over its Start: less padding, no disc behind the trophy, and the words on one line
	   where they fit, the muted ones after the lead. */
	:global(html[data-short~='500']) .night {
		padding: var(--ui-space-2) var(--ui-space-3);
	}

	:global(html[data-short~='500']) .disc {
		width: auto;
		height: auto;
		background: none;
	}

	:global(html[data-short~='500']) .words {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--ui-space-2);
	}
</style>
