<script lang="ts">
	// The buttons under a finished Daily Trivia's result that share it as a text, as the production
	// client's: the platform's own share, "Share" or "Share on Discord", which copies where the
	// platform has none, the screen's main action; and "Copy", beside it, the lesser; and the line
	// under them, which screen readers hear as it changes: "Copied: paste it anywhere", "Couldn't copy
	// it", or the platform's failure, which points to "Copy". Each press asks the platform straight
	// away.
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
				<div class="one">
					<GameButton icon={ICONS.share} onclick={() => sharing.share(text)}>
						{i18n.t(sharing.shareLabel)}
					</GameButton>
				</div>
			{/if}
			{#if sharing.copies}
				<div class="one">
					<GameButton look="secondary" icon={COPY} onclick={() => sharing.copy(text)}>
						{i18n.t('daily.copy')}
					</GameButton>
				</div>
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
		gap: var(--ui-space-2);
	}

	/* Side by side, an equal share of the row each, and one under the other where the row is too
	   narrow for both. */
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ui-space-3);
	}

	.one {
		flex: 1 1 10em;
		min-width: 0;
	}

	.said {
		margin: 0;
		font-weight: 700;
		text-align: center;
	}

	/* On a computer, at the start of a wider column, each as wide as its words, and never narrower
	   than a phone's least. */
	:global([data-layout='computer']) .one {
		flex: none;
		min-width: 10em;
	}

	:global([data-layout='computer']) .said {
		text-align: start;
	}
</style>
