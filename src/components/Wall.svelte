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
>
	{#each data as item}
		{@const src = `assets/images/${id}/${item.id}.jpg`}
		<!-- random x,y,r nudging; the 0–1 jitter values are seeded in +page.server.js
		     so server and browser render identical positions (no jump on hydration).
		     The x/y jitter is scaled by --gap in CSS, so the nudge shrinks with the gap on mobile. -->
		{@const r = item.jitterRotate * 6 - 3}
		{@const s = 0.75 + item.jitterScale * maxScale}
		<!-- width/height (read at build time) let the browser reserve each clipping's
		     space before it lazy-loads, so the columns don't re-flow while scrolling -->
		<img
			{src}
			width={item.w}
			height={item.h}
			alt=""
			loading="lazy"
			decoding="async"
			style="--r: {r}deg; --jitter-x: {item.jitterX}; --jitter-y: {item.jitterY}; --s: {s}"
		/>
	{/each}
</div>

<style>
	/* masonry via CSS columns: each image stacks directly under the one above it
	   in its column, so there are no vertical gaps.
	   Note: columns fill top-to-bottom, so source order reads DOWN column 1, then column 2… */
	/* @HUMAN: [Mobile] 2 columns on phones, 3 on tablets, 5 on desktop; adjust breakpoints to taste. */
	.c {
		/* column gap AND the max random nudge distance for each clipping.
		   @HUMAN: [Mobile] smaller on phones so the narrow columns don't get crowded. */
		--gap: 1rem;
		column-count: 3;
		column-gap: var(--gap);
		padding: 2rem var(--gap) 4rem;
		max-width: var(--max-view-width);
		margin: 0 auto;
	}

	.c.smaller {
		column-count: 1;
		--gap: 2rem;
	}

	img {
		display: block;
		width: 100%;
		/* keeps the aspect ratio from the width/height attributes when width is 100% */
		height: auto;
		margin-bottom: calc(var(--gap) / 2);
		break-inside: avoid;
		filter: drop-shadow(0.15rem 0.15rem 0.2rem rgba(0, 0, 0, 0.5));
		/* centered jitter: up to half a gap left/right, and an eighth of a gap up/down */
		transform: rotate(var(--r))
			translate(
				calc((var(--jitter-x) - 0.5) * var(--gap)),
				calc((var(--jitter-y) - 0.5) * var(--gap) / 4)
			);
	}

	@media screen and (min-width: 500px) {
		.c.smaller {
			column-count: 2;
		}
	}

	@media screen and (min-width: 800px) {
		.c {
			--gap: 2rem;
			column-count: 4;
		}
	}

	@media screen and (min-width: 1000px) {
		.c {
			--gap: 2rem;
			column-count: 3;
		}

		.c.smaller {
			column-count: 2;
		}
	}

	@media screen and (min-width: 1250px) {
		.c {
			column-count: 4;
		}
	}

	@media screen and (min-width: 1500px) {
		.c {
			column-count: 5;
		}
	}

	@media screen and (min-width: 1750px) {
		.c {
			column-count: 6;
		}

		.c.smaller {
			column-count: 3;
		}
	}

	@media screen and (min-width: 2000px) {
		.c {
			column-count: 7;
		}
	}
</style>
