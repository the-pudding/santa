<script>
	import Hero from "$components/Hero.svelte";
	import Animation from "$components/Animation.svelte";
	import Age from "$components/charts/Age.svelte";
	import Evidence from "$components/charts/Evidence.svelte";
	import Christmas from "$components/charts/Christmas.svelte";
	import Nice from "$components/charts/Nice.svelte";
	import Wall from "$components/Wall.svelte";
	import Doodles from "$components/Doodles.svelte";
	import ItemsByAge from "$components/charts/ItemsByAge.svelte";
	import ItemsByGender from "$components/charts/ItemsByGender.svelte";
	import HedgesByAge from "$components/charts/HedgesByAge.svelte";
	import Switch from "$components/ui/Switch.svelte";
	import { getContext } from "svelte";
	import { group } from "d3";
	import arrangeCrops from "$actions/arrangeCrops.js";
	import getStageRatio from "$utils/getStageRatio.js";
	import useWindowDimensions from "$runes/useWindowDimensions.svelte.js";

	const { content } = $props();

	// joined + parsed at build time in src/routes/+page.server.js
	const { letterData } = getContext("data");

	const charts = {
		Age,
		Christmas,
		Evidence,
		Nice,
		ItemsByGender,
		ItemsByAge,
		HedgesByAge
	};

	// only letters with a crop get drawn; grouped once so each section can look up its own
	const lettersBySection = group(
		letterData.filter((d) => d.crop),
		(d) => d.section
	);

	// sections that show one plain, unblurred letter instead of the crop stage
	// ("regular" column in letters.csv); first flagged letter per section wins
	const regularLetterBySection = new Map(
		letterData
			.filter((d) => d.regular)
			.toReversed()
			.map((d) => [d.section, d])
	);

	const windowDimensions = new useWindowDimensions();

	const LETTER_SCALE = 0.5;

	// each section's stage height as a fraction of its width, sized to fit its lowest letter
	// (see $utils/getStageRatio.js for the geometry); recomputed when letterScale changes
	const stageRatioBySection = $derived(
		new Map(
			[...lettersBySection].map(([section, sectionLetters]) => [
				section,
				getStageRatio(sectionLetters, LETTER_SCALE)
			])
		)
	);

	// @HUMAN: [Design] crops render at this fraction of their natural pixel width
	// (capped at 90% of the view's width so they never overflow on mobile / zoom).
	// Scales crops fluidly with viewport width: 0.25× at ≤1200px up to 0.45× at ≥2000px,
	// linear in between (matches the old 1600/1800 breakpoints exactly, minus the jumps).
	// @HUMAN: [Design] Tweak the min/max scale or width range to taste.
	const CROP_SCALE_MIN = 0.5;
	const CROP_SCALE_MAX = 1;
	const CROP_WIDTH_MIN = 1200;
	const CROP_WIDTH_MAX = 2000;
	let cropScale = $derived.by(() => {
		const progress =
			(windowDimensions.width - CROP_WIDTH_MIN) /
			(CROP_WIDTH_MAX - CROP_WIDTH_MIN);
		const clampedProgress = Math.min(1, Math.max(0, progress));
		return CROP_SCALE_MIN + clampedProgress * (CROP_SCALE_MAX - CROP_SCALE_MIN);
	});

	// @HUMAN: [Copy] move these to the Google Doc / copy.json once wording is final.
	const TOGGLE_LABEL = "Show captions";
	const TOGGLE_NOTE =
		"Shows captions on the letter images. The same text is in each section's Read transcriptions list.";
	// "Read transcription" for one letter, "Read transcriptions" for several
	const transcriptsSummary = (count) =>
		count === 1 ? "Read letter" : "Read all quotes";

	// one shared toggle for every section's on-image captions. Visual only: screen
	// readers get the transcriptions from the <details> list in the text panel.
	// @HUMAN: [Design] on by default since kids' handwriting is hard for many readers; flip if it's too busy.
	let showTranscripts = $state(true);

	// measured height of each section's text panel (by section index); fed to CSS as
	// --text-h so a panel taller than the viewport sticks by its bottom edge instead of its top
	let textHeights = $state([]);

	// position/rotation/size of a letter in the view, plus its aspect ratio so the
	// box has the right height before (or without) the image loading
	function letterStyle({ x, y, r, s, letterW, letterH }) {
		return `--x: ${x}%; --y: ${y}%; --r: ${r}deg; --s: ${s}%; --aspect: ${letterW} / ${letterH};`;
	}
</script>

<!--
	each section's letters are drawn as two stacked layers:
	1) blurred full letters
	2) crops with on-image transcription captions
	the whole stage is aria-hidden: the same transcriptions live in a linear
	<details> list in the text panel, so screen readers get them once, in order.
	.letter's transform makes it a stacking context, so z-index can't lift a crop
	above *other* letters' blurred images — the layer order does. Both layers
	share the same --x/--y/--aspect boxes so the crops line up with their letters.
-->
{#snippet letters(sectionLetters)}
	<!-- showTranscripts is passed so toggling (which changes crop heights) re-runs the layout -->
	<!-- the global Switch must stay OUTSIDE this aria-hidden box (focusable controls can't be aria-hidden) -->
	<div
		class="stage"
		style="--stage-ratio: {stageRatioBySection.get(
			sectionLetters[0].section
		)}; --letter-scale: {LETTER_SCALE};"
		aria-hidden="true"
		use:arrangeCrops={{ selector: ".crop", showTranscripts }}
	>
		<div class="layer">
			<div class="layer-inner">
				{#each sectionLetters as letter (letter.id)}
					<div class="letter tinted" style={letterStyle(letter)}>
						<img
							class="blurred"
							src="assets/images/faves/blurred/{letter.id}.jpg"
							alt=""
							width={letter.letterW}
							height={letter.letterH}
							loading="lazy"
							decoding="async"
						/>
					</div>
				{/each}
			</div>
		</div>

		<!-- plain divs, not ul/li: this whole stage is aria-hidden, so list semantics
		     would do nothing (the <details> list in the text panel is the accessible version) -->
		<div class="layer">
			<div class="layer-inner">
				{#each sectionLetters as letter (letter.id)}
					{@const { id, r, nx, ny, cx, cy, cw, ch, cropW, cropH, text } =
						letter}
					{@const cropCenter = `--cx: ${cx + cw / 2}%; --cy: ${cy + ch / 2}%;`}
					<div class="letter" style={letterStyle(letter)}>
						<div class="leader" style={cropCenter}></div>
						<figure
							class="crop"
							style="{cropCenter} --crop-w: {cropW * cropScale}px;"
							data-r={r}
							data-nx={nx}
							data-ny={ny}
						>
							<img
								src="assets/images/faves/cropped/{id}.jpg"
								alt=""
								width={cropW}
								height={cropH}
								loading="lazy"
								decoding="async"
							/>
							{#if showTranscripts}
								<figcaption>{@html text}</figcaption>
							{/if}
						</figure>
					</div>
				{/each}
			</div>
		</div>
	</div>
{/snippet}

{#snippet controls()}
	<!-- one global toggle, rendered once right after the hero. Sticky (not fixed) inside .c,
	     so it scrolls in with the story, then pins to the top for every section after.
	     Zero height so it takes no space in the layout. Coming after the hero in the DOM
	     also puts it after the hero (and its pause button) in Tab order. -->
	<div class="controls">
		<!-- the captions it toggles are aria-hidden, so tell screen reader users the
		     switch is visual-only and where their version lives -->
		<Switch
			bind:checked={showTranscripts}
			labelText={TOGGLE_LABEL}
			labelPosition="left"
			size="sm"
			aria-describedby="transcripts-note"
		/>
		<span id="transcripts-note" class="sr-only">{TOGGLE_NOTE}</span>
	</div>
{/snippet}

<div class="c">
	{#each content as { text, view, viewAlt, id }, sectionIndex}
		{@const sectionLetters = lettersBySection.get(id)}
		{@const sectionWall = view === "Wall"}
		{@const regularLetter = regularLetterBySection.get(id)}
		<!-- letters listed in the text panel's transcript: the crop letters, or the
		     single "regular" letter if it has a transcription -->
		{@const transcriptLetters =
			sectionLetters ?? (regularLetter?.text ? [regularLetter] : null)}
		<!-- div, not <section>: it's one continuous story, and these parts have no headings -->
		<div class="section" {id}>
			<div
				class="text"
				class:sticky={textHeights[sectionIndex] > 0}
				bind:clientHeight={textHeights[sectionIndex]}
				style="--text-h: {textHeights[sectionIndex] ?? 0}px;"
			>
				{#each text as item}
					{@const Chart = item.type === "chart" ? charts[item.value] : null}
					{#if item.type === "text"}
						<p>{@html item.value}</p>
					{:else if Chart}
						<Chart {id}></Chart>
					{:else if item.type === "h1"}
						<Hero></Hero>
					{/if}
				{/each}

				<!-- linear, text-only version of this section's letters (the accessible source of truth) -->
				{#if transcriptLetters}
					<div class="transcripts">
						<details>
							<summary>{transcriptsSummary(transcriptLetters.length)}</summary>
							<ul>
								{#each transcriptLetters as letter (letter.id)}
									<!-- @HUMAN: [Copy] consider adding the writer's age (letter.age) here and on the caption. -->
									<li><blockquote>{@html letter.text}</blockquote></li>
								{/each}
							</ul>
						</details>
					</div>
				{/if}
			</div>

			<div class="view" class:centered={regularLetter}>
				{#if sectionLetters}
					{@render letters(sectionLetters)}
				{:else if regularLetter}
					<img
						class="regular"
						src="assets/images/faves/regular/{regularLetter.id}.jpg"
						alt="A handwritten letter to Santa"
						width={regularLetter.regularW}
						height={regularLetter.regularH}
						style:rotate="{regularLetter.r}deg"
						loading="lazy"
						decoding="async"
					/>
				{:else if sectionWall}
					<Wall {id} alt={viewAlt}></Wall>
				{:else if view === "Doodles"}
					<div class="extra-paper doodles top"></div>
					<Doodles alt={viewAlt}></Doodles>
					<div class="extra-paper doodles bottom"></div>
				{:else if text[0].type === "h1"}
					<Animation></Animation>
					<div class="extra-paper"></div>
				{:else}
					<mark>{view}</mark>
				{/if}
				<div class="grain"></div>
			</div>
		</div>

		<!-- @HUMAN: [Design] assumes the hero is the first section in copy.json -->
		{#if sectionIndex === 0}
			{@render controls()}
		{/if}
	{/each}
</div>

<style>
	/* zero-height sticky strip: the switch hangs below it, pinned top-right */
	.controls {
		position: sticky;
		top: 0;
		height: 0;
		display: flex;
		justify-content: flex-end;
		align-items: flex-start;
		z-index: var(--z-overlay);
	}

	.controls :global(.bits-switch) {
		padding: 0.5rem 1rem;
	}
	.section {
		display: flex;
		flex-direction: column;
	}
	/* Mobile: Move illo above h1 */
	.section:first-child .view {
		order: -1;
	}

	/* @HUMAN: [Design] first-pass styling for the transcript list */
	.transcripts {
		flex: 1;
		margin: 1rem 0;
	}

	details {
		font-family: var(--font-form);
		font-size: var(--12px);
		overflow-y: auto;
	}

	details summary {
		cursor: pointer;
		/* comfortable hit area (WCAG 2.5.8) */
		padding: 0.5rem 0;
		color: var(--color-focus);
	}

	/* reset.css only styles focus on buttons/links/inputs */
	details summary:focus-visible {
		outline: 2px solid var(--color-focus);
		outline-offset: 2px;
	}

	details ul {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0;
	}

	details li + li {
		margin-top: 1rem;
	}

	details blockquote {
		margin: 0;
		padding-left: 1rem;
		border-left: 0.25rem solid var(--color-primary);
	}
	.text {
		padding: 1rem;
	}

	#anatomy .text {
		padding-top: 4rem;
	}

	/* plain unblurred letter ("regular" in letters.csv), centered in its view */
	.view.centered {
		display: flex;
		/* align-items: center; */
		justify-content: center;
		padding: 2rem 1rem;
	}

	/* @HUMAN: [Design] size cap for the plain letter; tweak to taste */
	.regular {
		display: block;
		width: auto;
		height: auto;
		max-width: min(90%, 40rem);
		max-height: 85svh;
		/* flex items stretch to the row's height by default, which distorted the letter on
		   tall screens; flex-start keeps height: auto, so the aspect ratio holds */
		align-self: flex-start;
		/* backstop: if both caps ever bind, letterbox instead of squishing */
		object-fit: contain;
		filter: drop-shadow(0.25rem 0.25rem 0.375rem rgba(0, 0, 0, 0.5));
	}

	.stage {
		z-index: 2;
		overflow: hidden;
		position: relative;
		/* top offset of the letter layers (see .layer-inner) */
		--stage-top: 2rem;
		/* @HUMAN: [Design] extra room below the lowest letter for crops + captions,
		   which are fixed px (not width-based) so they can't be part of --stage-ratio. */
		--stage-buffer: 4rem;
		/* --stage-ratio is computed per section from letters.csv (getStageRatio.js).
		   min(100%, var(--max-view-width)) mirrors .layer-inner's max-width, since letters size against that. */
		padding-bottom: calc(
			min(100%, var(--max-view-width)) * var(--stage-ratio, 2) +
				var(--stage-top) + var(--stage-buffer)
		);
		/* lets crops size against this box with cqw units */
		container-type: inline-size;
		/* @HUMAN: [Perf] browser skips rendering off-screen sections. Height comes from
		   padding, so nothing collapses. Remove if crops ever look misplaced on first scroll. */
		content-visibility: auto;
	}

	/* both layers' inners are positioned against .stage with the same top offset,
	   so the crops layer lines up exactly with the blurred layer below it */
	.layer-inner {
		max-width: var(--max-view-width);
		position: absolute;
		width: 100%;
		top: var(--stage-top);
		bottom: 0;
		left: 50%;
		transform: translateX(-50%);
	}

	.letter {
		/* explicit width so margin-left can't shrink it (auto width = container − margins) */
		/* --letter-scale comes from LETTER_SCALE in the script (shared with the stage-height math) */
		width: calc(var(--s) * var(--letter-scale));
		/* reserves the letter's height before its image loads (sizes read at build time) */
		aspect-ratio: var(--aspect);
		position: absolute;
		transform: rotate(var(--r)) translateX(-50%);
		transform-origin: 50% 50%;
		margin-top: var(--y);
		margin-left: var(--x);
	}

	.blurred {
		width: 100%;
		height: 100%;
		/* paper-colored placeholder: fills the letter's exact box (via .letter's aspect-ratio)
		   and casts the drop-shadow before the image loads, then the image paints over it */
		/* @HUMAN: [Design] placeholder color; pick something close to the average paper tone */
		background: var(--color-gray-50);
		/* @HUMAN: [Perf] testing drop-shadow vs. the old box-shadow: 0 0 1rem rgba(0, 0, 0, 0.5) */
		filter: drop-shadow(0.25rem 0.25rem 0.375rem rgba(0, 0, 0, 0.5));
	}

	/* red tint over the blurred letter: a brand-red layer multiplied onto the image,
	   so whites become light red and the ink stays dark. .letter's transform makes it
	   its own stacking context, so the blend only touches this letter (not the page). */
	.letter.tinted::after {
		content: "";
		position: absolute;
		inset: 0;
		/* @HUMAN: [Design] tint color + strength; raise opacity for a stronger red */
		background: var(--color-xmas-red-light);
		opacity: 0.75;
		mix-blend-mode: multiply;
		pointer-events: none;
		display: none;
	}

	/* line from the crop's original spot on the letter to where arrangeCrops moved it.
	   --dx/--dy live on .letter (local, rotated space) so no rotation math is needed */
	.leader {
		--line: 0.125rem;
		--dot: 0.5rem;
		position: absolute;
		top: var(--cy);
		left: var(--cx);
		width: hypot(var(--dx, 0px), var(--dy, 0px));
		height: var(--line);
		background: var(--color-primary);
		transform-origin: 0 50%;
		transform: translateY(-50%) rotate(atan2(var(--dy, 0px), var(--dx, 0px)));
		pointer-events: none;
	}

	.leader::before {
		content: "";
		position: absolute;
		/* centered on the line's start */
		left: calc(var(--dot) / -2);
		top: calc((var(--line) - var(--dot)) / 2);
		width: var(--dot);
		height: var(--dot);
		border-radius: 50%;
		background: inherit;
	}

	.crop {
		position: absolute;
		top: var(--cy);
		left: var(--cx);
		/* natural size × cropScale, but never wider than the view (reflow at 320px / 400% zoom) */
		width: min(var(--crop-w), 90cqw);
		margin: 0;
		overflow: hidden;
		background: var(--color-bg);
		border: 0.25rem solid var(--color-primary);
		border-radius: var(--radius-sm);
		/* box-shadow, not filter: drop-shadow — a filter on a transformed, overflow:hidden box
		   rasterizes it as one layer that browsers (esp. Safari) don't always repaint when the
		   caption text changes, leaving captions clipped or blank. The box is a plain rectangle,
		   so box-shadow looks the same. */
		box-shadow: 0 0 1rem rgba(0, 0, 0, 0.5);
		/* gives each crop its own GPU layer (the perf win the filter was providing as a
		   side effect), so the blurred shadow isn't repainted on every scroll/re-arrange.
		   @HUMAN: [Perf] check with DevTools → Rendering → Paint flashing; if captions look
		   soft/blurry in Safari, remove this line. */
		will-change: transform;
		/* --dx/--dy set by arrangeCrops (keeps crops on screen + not overlapping) */
		transform: translate(-50%, -50%) translate(var(--dx, 0px), var(--dy, 0px));
	}

	.crop img {
		width: 100%;
	}

	/* @HUMAN: [Design] caption type is a first pass — overrides the global uppercase figcaption. */
	.crop figcaption {
		margin: 0;
		padding: 0.5rem;
		font-family: var(--font-form);
		font-size: var(--14px);
		line-height: 1.125;
		text-transform: none;
		color: var(--color-fg);
		border-top: 1px solid var(--color-primary);
	}

	@media screen and (min-width: 1000px) {
		/* Shared layout numbers: the text column's width/padding also position the stripe below. */
		/* @HUMAN: [Design] Tweak --stripe-size (band thickness) / --stripe-width (border width). */
		.c {
			--text-w: min(35%, 35rem);
			--text-pad: 2rem;
			--stripe-width: 1rem;
			--stripe-size: 1rem;
			position: relative;
		}

		/* Candy-cane stripe: drawn ONCE down the whole page (not per section) so the pattern
		   stays continuous across section boundaries. It sits in the gap left by each
		   .view's transparent left border. 225deg starts the pattern at the top with cream. */
		.c::after {
			content: "";
			position: absolute;
			top: 0;
			bottom: 0;
			left: var(--text-w);
			width: var(--stripe-width);
			background: repeating-linear-gradient(
				225deg,
				var(--color-xmas-cream) 0 var(--stripe-size),
				var(--color-xmas-green) var(--stripe-size) calc(var(--stripe-size) * 2),
				var(--color-xmas-red) calc(var(--stripe-size) * 2)
					calc(var(--stripe-size) * 3)
			);
			pointer-events: none;
		}
		.c::before {
			content: "";
			position: absolute;
			top: 0;
			bottom: 0;
			left: var(--text-w);
			width: var(--stripe-width);
			z-index: 1;
			pointer-events: none;

			/* 1. Gentle horizontal lighting */
			background: linear-gradient(
				90deg,
				rgba(255, 255, 255, 0.2) 0%,
				rgba(255, 255, 255, 0.05) 35%,
				rgba(0, 0, 0, 0) 65%,
				rgba(0, 0, 0, 0.12) 100%
			);

			/* 2. Softened edge bevels */
			box-shadow:
				inset 1px 0 1px rgba(255, 255, 255, 0.25),
				inset -1px 0 1px rgba(0, 0, 0, 0.15);
		}

		.controls :global(.bits-switch) {
			padding: var(--text-pad);
		}

		.section {
			flex-direction: row;
			z-index: 3;
		}
		.section:first-child .view {
			order: 0;
			background: var(--color-bg-red);
			padding-bottom: 2rem;
			overflow-x: clip;
			overflow-y: visible;
		}
		.section:nth-last-child(2) .view{
			background: var(--color-bg-red);
			overflow-x: clip;
			overflow-y: visible;
		}
		.section:first-child .view::before{
			pointer-events: none;
			z-index: 5;
			content:'';
			position: absolute;
			height: 2rem;
			width: 100%;
			bottom: -1rem;
			background: var(--color-bg-red);
			transform: rotate(1.5deg);
			box-shadow: 0 4px 4px rgba(0,0,0,0.5);
		}

		.text {
			z-index: 3;
			display: flex;
			flex-direction: column;
			width: var(--text-w);
			padding: var(--text-pad);
			align-self: flex-start;
			min-height: 100svh;
		}

		/* Only sticky once JS has measured the panel (no JS = plain scrolling, all text readable).
		   Short panels stick at the top as usual. Taller-than-viewport panels get a
		   negative top (by the overflow amount), so they scroll normally until their
		   bottom edge reaches the viewport bottom, then stick there — all text stays reachable. */
		.text.sticky {
			position: sticky;
			top: min(0px, calc(100svh - var(--text-h)));
		}

		/* .text is a flex column, so the global `main p` auto side margins would shrink
		   paragraphs to their content width; zero them so they fill the panel */
		.text p {
			margin-top: 0;
			margin-inline: 0;
		}

		details {
			font-size: var(--14px);
		}
		.transcripts {
			margin: 2rem 0;
		}

		.view {
			flex: 1;
			min-height: 100svh;
			/* transparent gap that the page-long stripe (.c::before) shows through */
			border-left: var(--stripe-width) solid transparent;
			/* background: var(--color-bg-green) padding-box; */
			background: var(--color-bg-red-dark) padding-box;

			overflow: hidden;
			position: relative;
			/* box-shadow: -4px 0 4px -4px rgba(0, 0, 0, 0.3); */
		}
		.view:after {
			content: "";
			position: absolute;
			inset: 0; /* Stretches the overlay to match the parent's exact dimensions */
			box-shadow: inset 10px 0 8px -8px rgba(0, 0, 0, 0.5);
			pointer-events: none; /* Crucial: allows users to click/select elements underneath */
			z-index: 10; /* Ensures it sits above child elements */
		}

		.stage {
			min-height: 100svh;
		}
		.extra-paper{
			pointer-events: none;
			z-index: 1;
			position: relative;
			background: var(--color-bg-red-shadow);
			width: 100%;
			height: 2rem;
			margin-top: 2rem;
			box-shadow: 0 4px 4px rgba(0,0,0,0.5);
		}
		.extra-paper.doodles{
			transform: rotate(-1deg);			
			z-index: 0;
		}
		.extra-paper.doodles.top{
			margin-top: -1rem;
			box-shadow:
			0 -4px 4px rgba(0,0,0,0.3),
			inset 0px -4px 4px rgba(0, 0, 0, 0.5);
		}
		.extra-paper.doodles.bottom{
			margin-top: 0;
			margin-bottom: -1rem;
			z-index: 2;
			box-shadow:
			0 4px 4px rgba(0,0,0,0.3),
			inset 0px 4px 4px rgba(0, 0, 0, 0.5);
		}
		.grain {
			pointer-events: none;
			position: absolute;
			overflow: clip;
			width: 100%;
			height: 100%;
			top: 0;
			left: 0;
		}
		.grain:before {
			content: "";
			mix-blend-mode: overlay;
			opacity: 0.2;
			background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.65' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3CfeComponentTransfer%3E%3CfeFuncR type='linear' slope='2.5' intercept='-.75'/%3E%3CfeFuncG type='linear' slope='2.5' intercept='-.75'/%3E%3CfeFuncB type='linear' slope='2.5' intercept='-.75'/%3E%3CfeFuncA type='linear' slope='0' intercept='1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
			background-repeat: repeat;
			background-size: 150px;
			position: absolute;
			inset: -150px;
		}
		#anatomy .text,
		#anatomy .view {
			padding-top: 4rem;
		}
	}
</style>
