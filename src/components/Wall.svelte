<script>
	import { getContext } from "svelte";
	const { dearSantaData, spellingData, percentData } = getContext("data");
	let { id } = $props();

	const dataMap = {
		"dear-santa": dearSantaData,
		spelling: spellingData,
		percent: percentData
	};

	const NUDGE = 32;
	let data = $derived(dataMap[id]);
	let columns = $derived(id === "percent" ? 3 : 7);
</script>

<!-- decorative: the same values are readable in the text column, so the whole
     wall is hidden from screen readers and each image gets an empty alt -->
<div class="c" aria-hidden="true" style="--columns: {columns};">
	{#each data as item}
		{@const src = `assets/images/${id}/${item.id}.jpg`}
		<!-- 3 consts for random x,y,r nudging -->
		{@const nx = Math.random() * NUDGE - NUDGE / 2}
		{@const ny = Math.random() * NUDGE - NUDGE / 2}
		{@const r = Math.random() * 6 - 3}
		{@const s = 0.75 + Math.random() * 0.5}
		<img
			{src}
			alt=""
			loading="lazy"
			decoding="async"
			style="--r: {r}deg; --nx: {nx}px; --ny: {ny}px; --s: {s}"
		/>
	{/each}
</div>

<style>
	/* masonry via CSS columns: each image stacks directly under the one above it
	   in its column, so there are no vertical gaps.
	   Note: columns fill top-to-bottom, so source order reads DOWN column 1, then column 2… */
	/* @HUMAN: [Mobile] 2 columns on phones, 3 on tablets, 5 on desktop; adjust breakpoints to taste. */
	.c {
		--gap: 16px;
		column-count: 3;
		column-gap: var(--gap);
		padding: 0 var(--gap) 4rem;
		max-width: var(--max-view-width);
		margin: 0 auto;
	}

	img {
		display: block;
		width: 100%;
		margin-bottom: var(--gap);
		break-inside: avoid;
		filter: drop-shadow(0 0 0.25rem rgba(0, 0, 0, 0.25));
		transform: rotate(var(--r)) translate(var(--nx), var(--ny)) scale(var(--s));
	}

	@media screen and (min-width: 600px) {
		.c {
			column-count: min(var(--columns), 5);
		}
	}

	@media screen and (min-width: 1024px) {
		.c {
			column-count: var(--columns);
		}
	}
</style>
