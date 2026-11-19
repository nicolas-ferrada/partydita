<script lang="ts">
	// Asking before streamer mode goes off where it ends the room's stream and brings its audience
	// in: a dialog over the whole screen, "Turn off streamer mode?", with how many watch and what
	// happens to them, by how many fit, from the room's view as it changes, then "Cancel" and "Turn
	// off". It opens with the focus on "Cancel", so that a press meant for something else never ends
	// the stream, and gives the focus back to what had it, the mode's switch. "Cancel", a tap outside,
	// Escape and B close it, Escape and B from whoever drives the keys.
	import type { RoomSnapshot } from '@partydita/core';
	import { Button, Dialog, type I18n } from '@partydita/ui';
	import { liveOffWarning, liveOffWords, type LiveOffWarning } from './liveOff';

	let {
		i18n,
		room,
		onTurnOff,
		onCancel,
	}: {
		i18n: I18n;
		/** The room as the stay has it now, whose view gives the counts. */
		room: RoomSnapshot | undefined;
		/** Turns streamer mode off, and closes the dialog. */
		onTurnOff: () => void;
		/** Closes the dialog, the mode still on. */
		onCancel: () => void;
	} = $props();

	const id = $props.id();
	// As last seen where the room no longer asks, as when its audience left meanwhile: what the
	// player read stays, and "Turn off" still turns it off.
	let seen: LiveOffWarning | undefined;
	const warning = $derived.by(() => {
		seen = liveOffWarning(room) ?? seen;
		return seen;
	});

	// The safe choice takes the focus first, before the dialog would take it on itself.
	const focusCancel = (safe: HTMLElement) => {
		safe.querySelector('button')?.focus();
	};
</script>

<Dialog
	title={i18n.t('liveOff.title')}
	describedby={warning && `${id}-words`}
	close={i18n.t('liveOff.cancel')}
	asks
	onClose={onCancel}
>
	{#if warning}
		<p id="{id}-words">{liveOffWords(i18n.t, warning)}</p>
	{/if}
	{#snippet actions()}
		<!-- "Cancel" then "Turn off", the primary, as a question's safe choice comes before its action. -->
		<span {@attach focusCancel}>
			<Button variant="secondary" onclick={onCancel}>{i18n.t('liveOff.cancel')}</Button>
		</span>
		<Button describedby={warning && `${id}-words`} onclick={onTurnOff}>
			{i18n.t('liveOff.turnOff')}
		</Button>
	{/snippet}
</Dialog>

<style>
	p {
		margin: 0;
	}
</style>
