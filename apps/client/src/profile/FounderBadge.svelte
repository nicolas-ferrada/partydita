<script lang="ts">
	// The founder's badge beside a founder's name: its icon and "Founder", on the tip's pink with ink
	// words, as the guest's is. What it means, having reached the founders' level during the beta, is
	// read by screen readers right after its word. The production client shows it in a tooltip,
	// which needs a hover or a long press: here nothing waits behind one.
	import { FOUNDERS_LEVEL } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import { FOUNDER_ICON } from './profileIcons';

	let { i18n }: { i18n: Pick<I18n, 't'> } = $props();

	const meaning = $derived(i18n.t('profile.founderMeans', { level: FOUNDERS_LEVEL }));
</script>

<span class="badge">
	<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
		<path d={FOUNDER_ICON} />
	</svg>
	{i18n.t('profile.founder')}<span class="hidden"> {meaning}</span>
</span>

<style>
	/* A chip within a line of words, no taller than the line it sits in. */
	.badge {
		display: inline-flex;
		align-items: center;
		gap: var(--ui-space-1);
		padding: 1px var(--ui-space-2);
		border-radius: var(--ui-radius-chip);
		background: var(--ui-tip);
		color: var(--ui-ink);
		font: var(--ui-text-chip);
		line-height: 1.4;
		white-space: nowrap;
	}

	svg {
		flex: none;
		width: 14px;
		height: 14px;
		fill: currentColor;
	}

	/* For screen readers only. */
	.hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
		white-space: nowrap;
	}
</style>
