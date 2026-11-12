<script lang="ts">
	// The notice that this version doesn't have a game the room names, the game running or the one
	// picked, with the platform's way to a version that has it, in the platform's words: a reload, or
	// closing the Activity, which come back to the same room. The room goes on meanwhile. Unlike any
	// other notice, its button takes the focus as it first comes within reach, for Enter, Space and a
	// gamepad's A, and a screen reader reads the notice with it: it stands for a game the player
	// can't play at all. Where the platform has no way, it only tells, as a status.
	import type { Platform } from '@partydita/core';
	import { Notice, type I18n } from '@partydita/ui';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';

	let {
		i18n,
		relaunch,
		reached,
	}: {
		i18n: I18n;
		/** The platform's way to leave this version for a newer one. */
		relaunch: Platform['relaunch'];
		/** Whether the notice is within reach now: nothing covers it, and its place shows. */
		reached: boolean;
	} = $props();

	// Once per showing, so that it never takes the focus back from where the player moved it.
	let taken = false;
	// Runs again as the notice comes within reach.
	const takeFocus: Attachment<HTMLElement> = (notice) => {
		if (!reached || taken) return;
		taken = true;
		const button = notice.querySelector('button');
		// Once what kept its place out of reach, as a cover that just went, is out of the way too.
		void tick().then(() => button?.focus());
	};

	const leave = () => {
		if (relaunch.available) relaunch.run(i18n.t);
	};
</script>

{#if relaunch.available}
	<Notice
		icon="help"
		title={i18n.t(relaunch.missingGame)}
		action={{ label: i18n.t(relaunch.label), onPress: leave }}
		{@attach takeFocus}
	/>
{:else}
	<Notice role="status" icon="help" title={i18n.t('game.missing')} />
{/if}
