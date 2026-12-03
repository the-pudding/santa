<script>
	import { getContext } from "svelte";
	const { dearSantaData, spellingData, percentData, othersData, beliefData } =
		getContext("data");
	let { id, alt } = $props();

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

<!-- The wall is announced as ONE image with a single summary (`alt`, from copy.json
     "viewAlt") instead of hundreds of individual clippings, so screen reader users
     get the gist without tabbing/arrowing through every item. role="img" makes the
     children presentational; each <img> also keeps alt="" as a belt-and-braces.
     If no alt is provided, the wall falls back to purely decorative (aria-hidden).
     @HUMAN: [Copy] Edit the wall summaries in the Google Doc under each section's "viewAlt". -->
<div
	class="c"
	class:smaller
	role={alt ? "img" : undefined}
	aria-label={alt || undefined}
	aria-hidden={alt ? undefined : "true"}
	style="--gap: {NUDGE}px;"
>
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
		filter: drop-shadow(0.15rem 0.15rem 0.2rem rgba(0, 0, 0, 0.5));
		transform: rotate(var(--r)) translate(var(--nx), var(--ny));
	}

	@media screen and (min-width: 700px) {
		.c {
			column-count: 3;
		}

		.c.smaller {
			column-count: 2;
		}
	}

	@media screen and (min-width: 1000px) {
		.c {
			column-count: 4;
		}
	}

	@media screen and (min-width: 1300px) {
		.c {
			column-count: 5;
		}
	}

	@media screen and (min-width: 1600px) {
		.c {
			column-count: 6;
		}

		.c.smaller {
			column-count: 3;
		}
	}

	@media screen and (min-width: 1900px) {
		.c {
			column-count: 7;
		}
	}
</style>
