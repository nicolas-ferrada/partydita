<script lang="ts">
	// The founder's badge, as the production client draws it beside a founder's name: its icon and
	// "Founder", in pink. What it means, having reached the founders' level during the beta, is read
	// by screen readers right after its word. The production client shows it in a tooltip, which
	// needs a hover or a long press: here nothing waits behind one.
	import { PALETTE, rgbOf } from '@partydita/game-kit/palette';
	import { FOUNDERS_LEVEL } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';
	import { FOUNDER_ICON } from './profileIcons';

	let { i18n }: { i18n: Pick<I18n, 't'> } = $props();

	const meaning = $derived(i18n.t('profile.founderMeans', { level: FOUNDERS_LEVEL }));
</script>

<span class="badge" style:--pink={PALETTE.pink} style:--pink-rgb={rgbOf(PALETTE.pink)}>
	<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
		<path d={FOUNDER_ICON} />
	</svg>
	{i18n.t('profile.founder')}<span class="hidden"> {meaning}</span>
</span>

<style>
	.badge {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 8px;
		border: 1px solid rgb(var(--pink-rgb) / 70%);
		border-radius: 8px;
		background: rgb(var(--pink-rgb) / 15%);
		color: var(--pink);
		font-size: 0.75rem;
		font-weight: 700;
		white-space: nowrap;
	}

	svg {
		flex: none;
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
