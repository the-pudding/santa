<script>
	import { getContext } from "svelte";
	import { randomLcg } from "d3";

	const { christmasTreeData } = getContext("data");

	// alt: one summary of the whole scatter for screen readers (like Wall's viewAlt)
	let { alt } = $props();

	// Seeded so the scatter is identical on the server and in the browser (no hydration
	// mismatch) and on every build. Change the seed for a different arrangement.
	// @HUMAN: [Design] try other seeds for a different scatter.
	const SEED = 0.25;

	// "Jittered grid": every tree gets a grid cell (so nothing piles up or leaves big holes),
	// then a random nudge, tilt, and size inside it so the rows/columns stop reading as a grid.
	// Nudges are % of the image's own size, so they scale with the column width.
	// A random stacking order lets some neighbors overlap a little, like doodles on a page.
	// @HUMAN: [Design] widen these ranges for a messier scatter, narrow them for a tidier one.
	const random = randomLcg(SEED);
	const between = (min, max) => min + random() * (max - min);

	const doodles = christmasTreeData.map((d) => ({
		id: d.id,
		nudgeX: between(-50, 50),
		nudgeY: between(-50, 50),
		rotate: between(-1, 1),
		scale: between(0.75, 1.25),
		layer: 1
		// layer: Math.floor(random() * 3)
	}));
</script>

<!-- Like Wall, the whole scatter is one image to screen readers (role="img" + alt),
     or purely decorative if no alt is passed. -->
<div
	class="doodles"
	role={alt ? "img" : undefined}
	aria-label={alt || undefined}
	aria-hidden={alt ? undefined : "true"}
>
	{#each doodles as doodle (doodle.id)}
		<img
			src="assets/images/christmas-tree/{doodle.id}.png"
			alt=""
			loading="lazy"
			decoding="async"
			style:translate="{doodle.nudgeX}% {doodle.nudgeY}%"
			style:rotate="{doodle.rotate}deg"
			style:scale={doodle.scale}
			style:z-index={doodle.layer}
		/>
	{/each}
</div>

<style>
	/* @HUMAN: [Mobile] 3 columns on phones, 5 on tablets, 7 on wide screens */
	.doodles {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		/* every doodle is a square box now, so rows and columns can share one gap */
		gap: 1rem;
		align-items: center;
		padding: 3rem 2rem 4rem;
		max-width: var(--max-view-width);
		margin: 0 auto;
	}

	img {
		position: relative;
		display: block;
		width: 100%;
		max-width: 20rem;
		/* each doodle fills the same square box, scaled down to fit without cropping,
		   so tall and wide drawings share one size cap (the PNGs are transparent, so
		   the leftover space in the square doesn't show) */
		aspect-ratio: 1;
		height: auto;
		object-fit: contain;
	}

	@media screen and (min-width: 600px) {
		.doodles {
			grid-template-columns: repeat(5, 1fr);
			gap: 1.5rem;
		}
	}

	@media screen and (min-width: 1200px) {
		.doodles {
			grid-template-columns: repeat(7, 1fr);
		}
	}
</style>
