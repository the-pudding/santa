<script>
	const { content } = $props();
</script>

<div class="c">
	{#each content as { text, view }}
		<div class="item">
			<div class="text">
				{#each text as { value }}
					<p>{@html value}</p>
				{/each}
			</div>

			{#if view}
				<div class="view">
					<mark>{view}</mark>
				</div>
			{/if}
		</div>
	{/each}
</div>

<style>
	@media screen and (min-width: 1024px) {
		.item {
			display: flex;
			margin-bottom: 2rem;
		}
		.text {
			width: 35%;
			max-width: 40rem;
			padding: 0 1rem;
		}

		.text p {
			margin-top: 0;
		}

		.view {
			flex: 1;
			min-height: 100svh;
			background: pink;
		}
	}
</style>
