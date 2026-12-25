<script lang="ts">
	// The field for a room's code, typed in any case, its letters set apart and in capitals as the
	// room shows its code, with "Join" beside it, which Enter in the field presses too. While its room
	// is on its way, "Join" says so, and a press waits for it, as it waits for another way in on its
	// way. What's wrong with the code says so under the field, and gives the focus back to it, its
	// letters selected, to fix them.
	import { ROOM_CODE_LENGTH } from '@partydita/protocol';
	import { Button, Field, type I18n } from '@partydita/ui';
	import { untrack } from 'svelte';

	let {
		i18n,
		label,
		joining,
		waiting = false,
		error,
		first = false,
		onJoin,
	}: {
		i18n: I18n;
		/** What the field is for, over it. */
		label: string;
		/** Whether the code's room is on its way. */
		joining: boolean;
		/** Whether another way in is on its way, which a press waits for. */
		waiting?: boolean;
		/** What's wrong with the code, in the language on screen. */
		error: string | undefined;
		/** Takes the focus as it first shows, where the screen opened for it. */
		first?: boolean;
		/** Joins the room with the code the player typed, and settles once that's done. */
		onJoin: (typed: string) => Promise<void>;
	} = $props();

	let typed = $state('');
	let field: HTMLInputElement | undefined;

	const join = async (): Promise<void> => {
		if (joining || waiting) return;
		await onJoin(typed);
		// Joined, the field may be gone, and so is what it said.
		if (!field?.isConnected || error === undefined) return;
		field.focus();
		field.select();
	};

	const onKey = (event: KeyboardEvent) => {
		if (event.key !== 'Enter' || event.isComposing) return;
		event.preventDefault();
		void join();
	};
</script>

{#snippet joinButton()}
	<Button variant="secondary" onclick={() => void join()}>
		{i18n.t(joining ? 'room.joining' : 'room.join')}
	</Button>
{/snippet}

<div class="code">
	<Field
		{label}
		bind:value={typed}
		{error}
		beside={joinButton}
		autocomplete="off"
		autocapitalize="characters"
		spellcheck="false"
		maxlength={ROOM_CODE_LENGTH}
		enterkeyhint="go"
		onkeydown={onKey}
		{@attach (input: HTMLInputElement) => {
			field = input;
			if (untrack(() => first)) input.focus({ preventScroll: true });
		}}
	/>
</div>

<style>
	/* A code's letters set apart and in capitals however they're typed, as the room shows its code. */
	.code :global(input) {
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}
</style>
