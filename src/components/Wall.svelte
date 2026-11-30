<script>
	import { getContext } from "svelte";
	const { dearSantaData, spellingData, percentData, othersData, beliefData } =
		getContext("data");
	let { id } = $props();

	const dataMap = {
		"dear-santa": dearSantaData,
		spelling: spellingData,
		percent: percentData,
		others: othersData,
		belief: beliefData
	};

	const NUDGE = 64;
	let data = $derived(dataMap[id]);
	let smaller = $derived(["percent", "others", "belief"].includes(id));
	// let maxScale = $derived(["percent", "others"].includes(id) ? 0.25 : 0.25);

	const maxScale = 0.25;
</script>

<!-- decorative: the same values are readable in the text column, so the whole
     wall is hidden from screen readers and each image gets an empty alt -->
<div class="c" class:smaller aria-hidden="true" style="--gap: {NUDGE}px;">
	{#each data as item}
		{@const src = `assets/images/${id}/${item.id}.jpg`}
		<!-- 3 consts for random x,y,r nudging -->
		{@const nx = Math.random() * NUDGE - NUDGE}
		{@const ny = (Math.random() * NUDGE) / 4 - NUDGE / 4}
		{@const r = Math.random() * 6 - 3}
		{@const s = 0.75 + Math.random() * maxScale}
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
		column-count: 2;
		column-gap: var(--gap);
		padding: 2rem var(--gap) 4rem;
		max-width: var(--max-view-width);
		margin: 0 auto;
	}

	.c.smaller {
		column-count: 1;
	}

	img {
		display: block;
		width: 100%;
		margin-bottom: calc(var(--gap) / 4);
		break-inside: avoid;
		filter: drop-shadow(0 0 0.25rem rgba(0, 0, 0, 0.25));
		transform: rotate(var(--r)) translate(var(--nx), var(--ny));
	}

	@media screen and (min-width: 600px) {
		.c {
			column-count: 3;
		}

		.c.smaller {
			column-count: 2;
		}
	}

	@media screen and (min-width: 800px) {
		.c {
			column-count: 4;
		}
	}

	@media screen and (min-width: 1000px) {
		.c {
			column-count: 5;
		}
	}

	@media screen and (min-width: 1400px) {
		.c {
			column-count: 6;
		}
	}

	@media screen and (min-width: 1600px) {
		.c {
			column-count: 7;
		}

		.c.smaller {
			column-count: 3;
		}
	}
</style>
