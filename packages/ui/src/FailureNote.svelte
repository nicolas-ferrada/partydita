<script lang="ts">
	// What shows where an action failed: why, in a line, and "Try again" when the failure offers
	// it, which runs the action once more on each press. A screen reader reads it as it shows.
	import type { Failure, MessageKey } from '@partydita/core';
	import Button from './Button.svelte';
	import type { I18n } from './i18n.svelte';

	let {
		i18n,
		note,
		onRetry,
	}: {
		i18n: I18n;
		/**
		 * The failure, as describeFailure tells it, or as a screen words what of its own failed, as a
		 * switch of language.
		 */
		note:
			Extract<Failure, { kind: 'note' }> | { readonly text: MessageKey; readonly retry: boolean };
		/** The action that failed, run once more. */
		onRetry: () => void;
	} = $props();
</script>

<div class="failure" role="alert">
	<p>{i18n.t(note.text)}</p>
	{#if note.retry}
		<Button quiet onclick={onRetry}>{i18n.t('failure.retry')}</Button>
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
