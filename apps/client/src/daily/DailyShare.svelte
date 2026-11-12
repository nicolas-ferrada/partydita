<script lang="ts">
	// The buttons under a finished Daily Trivia's result that share it as a text, as the production
	// client's: the platform's own share, "Share" or "Share on Discord", which copies where the
	// platform has none, and "Copy"; and the line under them, which screen readers hear as it
	// changes: "Copied: paste it anywhere", "Couldn't copy it", or the platform's failure, which points
	// to "Copy". Each press asks the platform straight away.
	import type { Capability, TextClipboard, TextShare } from '@partydita/core';
	import GameButton from '@partydita/game-kit/GameButton';
	import { ICONS } from '@partydita/game-kit/icons';
	import type { I18n } from '@partydita/ui';
	import { untrack } from 'svelte';
	import { fromStore } from 'svelte/store';
	import { COPY_ICON } from './dailyIcons';
	import { createDailySharing } from './dailySharing';

	let {
		i18n,
		text,
		textShare,
		clipboard,
	}: {
		i18n: Pick<I18n, 't'>;
		/** What's shared or copied. */
		text: string;
		/** The platform's way to share a text, or unavailable. */
		textShare: Capability<TextShare>;
		/** The platform's way to copy a text, or unavailable. */
		clipboard: Capability<TextClipboard>;
	} = $props();

	// The platform's ways stay as the page started.
	const sharing = untrack(() => createDailySharing({ textShare, clipboard }));
	const said = fromStore(sharing);
	const COPY = { d: COPY_ICON };
</script>

{#if sharing.shareLabel !== null || sharing.copies}
	<div class="share">
		<div class="buttons">
			{#if sharing.shareLabel !== null}
				<GameButton look="secondary" narrow icon={ICONS.share} onclick={() => sharing.share(text)}>
					{i18n.t(sharing.shareLabel)}
				</GameButton>
			{/if}
			{#if sharing.copies}
				<GameButton look="secondary" narrow icon={COPY} onclick={() => sharing.copy(text)}>
					{i18n.t('daily.copy')}
				</GameButton>
			{/if}
		</div>
		<!-- There while it says nothing too, so that screen readers hear what it comes to say. -->
		<p class="said" role="status">{said.current === null ? '' : i18n.t(said.current)}</p>
	</div>
{/if}

<style>
	.share {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 8px;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
	}

	/* The production client's mint. */
	.said {
		margin: 0;
		color: var(--kit-mint);
		font-weight: 700;
		text-align: center;
	}
</style>
