<script>
	import Button from "$components/ui/Button.svelte";

	// The sleigh loops forever, so readers need a way to stop it (WCAG 2.2.2 Pause, Stop, Hide).
	// @HUMAN: [Copy] button labels are hardcoded; move to copy.json if they need editing.
	let paused = $state(false);

	// Hand-placed trees. Each is drawn in one of two layers so the sleigh passes
	// between them: "back" trees sit higher up / smaller (farther away) and render
	// before the sleigh; "front" trees sit at the bottom edge, larger, and render after it.
	// left: % across the view (tree's left edge) | bottom: % up from the bottom | height: % of view height
	// @HUMAN: [Design] placement is a first pass; nudge positions/sizes and swap tree files freely.
	const trees = [
		{ src: "tree4", layer: "back", left: 19, bottom: 25, height: 22 },
		{ src: "tree6", layer: "back", left: 38, bottom: 45, height: 15 },
		{ src: "tree3", layer: "back", left: 72, bottom: 32, height: 24 },
		{ src: "tree1", layer: "front", left: 2, bottom: 7, height: 40 },
		{ src: "tree2", layer: "front", left: 54, bottom: 0, height: 52 },
		{ src: "tree5", layer: "front", left: 90, bottom: 3, height: 35 }
	];
	const backTrees = trees.filter((d) => d.layer === "back");
	const frontTrees = trees.filter((d) => d.layer === "front");
</script>

{#snippet treeLayer(layerTrees)}
	{#each layerTrees as tree}
		<img
			class="tree"
			src="assets/custom/{tree.src}.png"
			alt=""
			style:left="{tree.left}%"
			style:bottom="{tree.bottom}%"
			style:height="{tree.height}%"
		/>
	{/each}
{/snippet}

<!--
	Sleigh flies left -> right across the view on a loop, rocking nose up/down as it goes.
	Two nested layers so the two motions don't fight over one transform:
	- .flight slides the full width of the view (linear, infinite)
	- .sleigh rocks back and forth (rotate, ease-in-out)
-->
<div class="sky" class:paused>
	<!-- the label says what the button will do ("Pause animation" / "Play animation") -->
	<!-- @HUMAN: [Design] button position + variant are a first pass -->
	<div class="pause">
		<Button variant="secondary" size="sm" onclick={() => (paused = !paused)}>
			{#if paused}
				<svg
					viewBox="0 0 24 24"
					width="25"
					height="25"
					fill="currentColor"
					aria-hidden="true"
				>
					<path d="M8 5v14l11-7z" />
				</svg>
			{:else}
				<svg
					viewBox="0 0 24 24"
					width="25"
					height="25"
					fill="currentColor"
					aria-hidden="true"
				>
					<path d="M7 5h3v14H7zM14 5h3v14h-3z" />
				</svg>
			{/if}
			<span class="sr-only">{paused ? "Play" : "Pause"} animation</span>
		</Button>
	</div>

	<!-- scenery is decorative (empty alt); DOM order = stacking order:
	     mountains, back trees, sleigh, front trees -->
	<!-- inline so the relative path resolves against the page (works under any deploy base path) -->
	<div
		class="mountains"
		aria-hidden="true"
		style:background-image="url(assets/custom/mountain.png)"
	></div>
	{@render treeLayer(backTrees)}

	<div class="flight">
		<img
			class="sleigh"
			src="assets/custom/sleigh.png"
			alt="Santa in a sleigh pulled by reindeer"
		/>
	</div>

	{@render treeLayer(frontTrees)}
</div>

<style>
	.sky {
		/* @HUMAN: [Design] seconds for one full pass / one full rock (down + up) */
		--flight-duration: 8s;
		--rock-duration: 3s;
		--rock-angle: 7deg;

		position: relative;
		height: 100%;
		min-height: 20rem;
		overflow: hidden;
		z-index: 4;
	}

	/* mountain strip tiled across the full width, near the top */
	/* @HUMAN: [Design] strip position + height */
	.mountains {
		position: absolute;
		top: 10%;
		left: 0;
		width: 100%;
		height: 25%;
		background-repeat: repeat-x;
		/* shift the tile left so the view doesn't open on the image's exact left edge */
		/* @HUMAN: [Design] offset amount (in rem so it holds steady as the strip resizes) */
		background-position: -8rem bottom;
		background-size: auto 100%;
	}

	.tree {
		position: absolute;
		width: auto;
		max-width: none;
	}

	/* full-width track pinned 10% from the bottom; sliding it by 100% of its own
	   width carries the sleigh from just off the left edge to just off the right */
	.flight {
		position: absolute;
		left: 0;
		bottom: 10%;
		width: 100%;
		animation: fly var(--flight-duration) linear infinite;
	}

	.sleigh {
		display: block;
		width: 33%;
		max-width: 30rem;
		/* start fully off-screen left (its own width to the left of the track) */
		translate: -100% 0;
		animation: rock calc(var(--rock-duration) / 2) ease-in-out infinite
			alternate;
	}

	.paused .flight,
	.paused .sleigh {
		animation-play-state: paused;
	}

	/* above the front trees (later in the DOM) */
	.pause {
		position: absolute;
		top: 1rem;
		right: 1rem;
		z-index: var(--z-top);
	}

	@keyframes fly {
		from {
			translate: 0 0;
		}
		to {
			translate: 140% 0;
		}
	}

	/* negative = nose up (sleigh faces right) */
	@keyframes rock {
		from {
			rotate: calc(var(--rock-angle) * -1);
		}
		to {
			rotate: var(--rock-angle);
		}
	}

	/* no motion: park the sleigh, level, in the middle of the view (nothing to pause) */
	@media (prefers-reduced-motion: reduce) {
		.flight,
		.sleigh {
			animation: none;
		}

		.pause {
			display: none;
		}

		.sleigh {
			translate: none;
			margin-inline: auto;
		}
	}

	@media (min-width: 1000px) {
		.sleigh {
			width: 45%;
		}
	}
</style>
