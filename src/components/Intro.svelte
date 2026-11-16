<script>
	const { content } = $props();
	$inspect(content);
</script>

{#each content as item}
	{#if item.type === "text"}
		<p>{@html item.value}</p>
	{/if}
{/each}

<style>
	p {
		max-width: 40rem;
		margin: 1rem auto;
	}
</style>
