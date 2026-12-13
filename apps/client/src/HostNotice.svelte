<script lang="ts">
	// The notice of who hosts the room, as the player comes in or as the role changes hands, for the
	// few seconds it shows: what it says, and no button, since it goes by itself. Screen readers hear it from the page's own status, once,
	// wherever it shows, so this copy is for the eyes alone.
	import { Notice } from '@partydita/ui';

	let { text }: { text: string } = $props();
</script>

<Notice aria-hidden="true" icon="crown" title={text} />
