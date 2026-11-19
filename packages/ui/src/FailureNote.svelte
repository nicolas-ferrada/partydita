<script lang="ts">
	// What shows where an action failed: why, in a line, and "Try again" when the failure offers
	// it, which runs the action once more on each press, or the button that names another way past
	// it, as the platform's way to a newer version. A screen reader reads it as it shows.
	import type { Failure, MessageKey } from '@partydita/core';
	import Button from './Button.svelte';
	import type { I18n } from './i18n.svelte';

	let {
		i18n,
		note,
		onRetry,
		retryLabel = 'failure.retry',
	}: {
		i18n: I18n;
		/**
		 * The failure, as describeFailure tells it, or as a screen words what of its own failed, as a
		 * switch of language.
		 */
		note:
			Extract<Failure, { kind: 'note' }> | { readonly text: MessageKey; readonly retry: boolean };
		/** The action that failed, run once more, or the other way past it that `retryLabel` names. */
		onRetry: () => void;
		/** What the button says, "Try again" unless the way past the failure is another. */
		retryLabel?: MessageKey | undefined;
	} = $props();
</script>

<div class="failure" role="alert">
	<p>{i18n.t(note.text)}</p>
	{#if note.retry}
		<Button quiet onclick={onRetry}>{i18n.t(retryLabel)}</Button>
	{/if}
</div>

<style>
	/* On one line where it fits, and the button under the text where it doesn't. */
	.failure {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 8px 12px;
		text-align: center;
	}

	p {
		margin: 0;
		font-size: 0.9375rem;
	}
</style>
