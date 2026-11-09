<script lang="ts">
	// The question over the two options, as the production client asks it, big and heavy, bigger with
	// the options side by side and smaller on a low place, so that the options get the height.
	import type { DuelLayout } from '../layout';

	let { text, layout }: { text: string; layout: DuelLayout } = $props();
</script>

<p class={{ question: true, side: layout.sideBySide, low: layout.low }}>{text}</p>

<style>
	.question {
		flex: none;
		margin: 0 0 6px;
		font-size: 30px;
		font-weight: 900;
		line-height: 1.1;
		text-align: center;
	}

	.side {
		font-size: 40px;
	}

	.low {
		font-size: 22.5px;
	}

	.side.low {
		font-size: 30px;
	}
</style>
