<script lang="ts">
	// The founder's badge, as the production client draws it beside a founder's name: its icon and
	// "Founder", in pink. What it means, having reached the founders' level during the beta, is read
	// by screen readers right after its word. The production client shows it in a tooltip, which
	// needs a hover or a long press: here nothing waits behind one.
	import { PALETTE, rgbOf } from '@partydita/game-kit/palette';
	import { FOUNDERS_LEVEL } from '@partydita/protocol';
	import type { I18n } from '@partydita/ui';

	let { i18n }: { i18n: Pick<I18n, 't'> } = $props();

	const meaning = $derived(i18n.t('profile.founderMeans', { level: FOUNDERS_LEVEL }));

	// Material Icons' round workspace_premium (https://fonts.google.com/icons), as the production
	// client's badge draws it, from the @material-design-icons/svg package, version 0.14.15, under its
	// license in material-icons-license.txt beside this file: a path in a 24-unit square, filled.
	const ICON =
		'm10.92 12.75 1.08-.82 1.07.81c.39.29.92-.08.78-.55l-.42-1.36 1.2-.95c.37-.28.16-.88-.32-.88h-1.4l-.43-1.34a.5.5 0 0 0-.95 0L11.09 9H9.68c-.47 0-.68.6-.31.89l1.19.95-.42 1.36c-.14.47.39.84.78.55zM6 21.61c0 .68.67 1.16 1.32.95L12 21l4.68 1.56a.998.998 0 0 0 1.32-.95v-6.33A7.96 7.96 0 0 0 20 10c0-4.42-3.58-8-8-8s-8 3.58-8 8c0 2.03.76 3.87 2 5.28v6.33zM12 4c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6 2.69-6 6-6z';
</script>

<span class="badge" style:--pink={PALETTE.pink} style:--pink-rgb={rgbOf(PALETTE.pink)}>
	<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
		<path d={ICON} />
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
