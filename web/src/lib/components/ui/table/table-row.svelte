<script lang="ts">
	import { cn } from '#lib/utils.ts';

	type Props = import('svelte/elements').HTMLAttributes<HTMLTableRowElement> & {
		class?: string;
		children?: import('svelte').Snippet;
	};

	let { class: className, children, ...rest }: Props = $props();
</script>

<tr class={cn('border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted', className)} {...rest}>
	{@render children?.()}
</tr>
