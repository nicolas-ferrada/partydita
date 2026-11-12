<script lang="ts">
	// The notice that a new version of the app is ready, with the platform's way to get it: a
	// reload, or closing the app to open it again. Where the platform has none, it only tells.
	import type { Platform } from '@partydita/core';
	import { Notice, type I18n } from '@partydita/ui';

	let {
		i18n,
		relaunch,
	}: {
		i18n: I18n;
		/** The platform's way to leave this version for the new one. */
		relaunch: Platform['relaunch'];
	} = $props();

	const leave = () => {
		if (relaunch.available) relaunch.run(i18n.t);
	};
</script>

<Notice
	icon="reload"
	title={i18n.t('newVersion.title')}
	action={relaunch.available ? { label: i18n.t(relaunch.label), onPress: leave } : undefined}
/>
