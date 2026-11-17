<script lang="ts">
	// Where a switch of language failed, its texts unable to come: the language on screen stays and
	// says so, with "Try again", which asks for them once more. Nothing while no switch failed. Its
	// holder puts it where the switch has room for a line under it.
	import FailureNote from './FailureNote.svelte';
	import type { I18n } from './i18n.svelte';

	let { i18n }: { i18n: I18n } = $props();
</script>

{#if i18n.failed}
	{@const failed = i18n.failed}
	<FailureNote
		{i18n}
		note={{ text: 'language.failed', retry: true }}
		onRetry={() => i18n.setLocale(failed)}
	/>
{/if}
