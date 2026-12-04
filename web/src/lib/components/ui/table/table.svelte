<script lang="ts">
	import { cn } from '#lib/utils.ts';

	interface Props {
		class?: string;
		children?: import('svelte').Snippet;
	}

	let { class: className, children }: Props = $props();
</script>

<div class={cn('relative w-full overflow-auto', className)}>
	<table class="w-full caption-bottom text-sm">
		{@render children?.()}
	</table>
</div>
