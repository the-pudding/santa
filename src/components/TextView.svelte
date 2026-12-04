<script>
	import Hero from "$components/Hero.svelte";
	import Animation from "$components/Animation.svelte";
	import Age from "$components/charts/Age.svelte";
	import Evidence from "$components/charts/Evidence.svelte";
	import Christmas from "$components/charts/Christmas.svelte";
	import Nice from "$components/charts/Nice.svelte";
	import Wall from "$components/Wall.svelte";
	import Doodles from "$components/Doodles.svelte";
	import Method from "$components/Method.svelte";
	import ItemsByAge from "$components/charts/ItemsByAge.svelte";
	import ItemsByGender from "$components/charts/ItemsByGender.svelte";
	import HedgesByAge from "$components/charts/HedgesByAge.svelte";
	import Switch from "$components/ui/Switch.svelte";
	import Button from "$components/ui/Button.svelte";
	import emblaCarouselSvelte from "embla-carousel-svelte";
	import { getContext } from "svelte";
	import { group, max } from "d3";
	import getStageRatio from "$utils/getStageRatio.js";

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

	const LETTER_SCALE = 0.5;

	// Mobile carousel only: letters taller than this (height ÷ width) are cut off at the
	// bottom so one very narrow letter doesn't make the whole carousel huge. Desktop is uncut.
	// Every crop sits within the top 1.15 widths of its letter, so 1.5 never hides a crop.
	// @HUMAN: [Mobile] 1.5 currently trims 2 letters (…148003030 at 2.03, …2026 at 1.71).
	const MOBILE_MAX_ASPECT = 1.33;

	// EXPERIMENTAL desktop hover zoom on crops (see the matching CSS block).
	// @HUMAN: [Design] zoom amount; also feeds the keep-on-screen math below.
	const CROP_HOVER_SCALE = 1.5;

	// Picks which edge a crop zooms FROM so the enlarged crop stays inside the stage.
	// A crop normally grows from its center; if that would push it past the left/right
	// (or top/bottom) edge, it grows from that edge instead, i.e. away from it.
	// Works in desktop layer units, % of the layer width (margin-top % is width-based too),
	// and ignores each letter's small tilt (±4°), so corner crops may still clip a few px.
	function cropZoomOrigin(letter, stageRatio) {
		const { x, y, s, cx, cy, cw, ch, letterW, letterH } = letter;
		const letterWidth = s * LETTER_SCALE;
		const letterHeight = (letterWidth * letterH) / letterW;
		const cropLeft = x - letterWidth / 2 + (cx / 100) * letterWidth;
		const cropWidth = (cw / 100) * letterWidth;
		const cropTop = y + (cy / 100) * letterHeight;
		const cropHeight = (ch / 100) * letterHeight;
		// how far each side grows when scaling from the center
		const growX = ((CROP_HOVER_SCALE - 1) * cropWidth) / 2;
		const growY = ((CROP_HOVER_SCALE - 1) * cropHeight) / 2;

		let originX = "center";
		if (cropLeft - growX < 0) originX = "left";
		else if (cropLeft + cropWidth + growX > 100) originX = "right";

		let originY = "center";
		if (cropTop - growY < 0) originY = "top";
		else if (cropTop + cropHeight + growY > stageRatio * 100)
			originY = "bottom";

		return `${originX} ${originY}`;
	}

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

	// mobile carousel: the tallest letter's height ÷ width in each section. Every slide
	// is the same width, so this sets the carousel's height, and lets each caption
	// line up at the same spot at the bottom (just above the prev/next buttons).
	const tallestAspectBySection = new Map(
		[...lettersBySection].map(([section, sectionLetters]) => [
			section,
			max(sectionLetters, (d) =>
				Math.min(d.letterH / d.letterW, MOBILE_MAX_ASPECT)
			)
		])
	);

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
	let showTranscripts = $state(false);

	// measured height of each section's text panel (by section index); fed to CSS as
	// --text-h so a panel taller than the viewport sticks by its bottom edge instead of its top
	let textHeights = $state([]);

	// position/rotation/size of a letter in the view, plus its aspect ratio so the
	// box has the right height before (or without) the image loading.
	// --slide is the letter's carousel column on mobile (1-based, for grid-column).
	// --aspect-mobile is the same box with very tall letters cut off (see MOBILE_MAX_ASPECT).
	function letterStyle({ x, y, r, s, letterW, letterH }, index) {
		const mobileH = Math.min(letterH, letterW * MOBILE_MAX_ASPECT);
		return `--x: ${x}%; --y: ${y}%; --r: ${r}deg; --s: ${s}%; --aspect: ${letterW} / ${letterH}; --aspect-mobile: ${letterW} / ${mobileH}; --slide: ${index + 1};`;
	}

	// Mobile carousel: below this width each section's letters become a one-at-a-time
	// swipeable carousel. On desktop embla stays inactive and the free-form layout is untouched.
	// Mobile-first like the CSS: the carousel is on by default and switches off at desktop width.
	// @HUMAN: [Mobile] matches the 1000px desktop breakpoint in the CSS; keep the two in sync.
	const DESKTOP_QUERY = "(min-width: 1000px)";
	const carouselOptions = {
		active: true,
		breakpoints: { [DESKTOP_QUERY]: { active: false } },
		// .track holds BOTH layers, so blurred letters and crops slide together;
		// the crop-layer letters are the slides embla measures and snaps to
		container: ".track",
		slides: ".crops .letter",
		align: "center",
		// slide speed for prev/next and snapping after a swipe. Not milliseconds: lower is
		// faster; embla's default is 25 and it suggests staying within 20–60.
		// @HUMAN: [Design] nudge to taste.
		duration: 20,
		// without this, embla nudges the last slide off-center (to avoid empty space at the end)
		containScroll: false
	};

	// @HUMAN: [Copy] move these to the Google Doc / copy.json once wording is final.
	const PREV_LABEL = "Previous letter";
	const NEXT_LABEL = "Next letter";

	// one embla instance per section (keyed by section id), plus the current slide
	// for the prev/next buttons and the "2 / 5" counter
	const carouselApis = {};
	let carouselIndex = $state({});

	function onCarouselInit(section, event) {
		const emblaApi = event.detail;
		carouselApis[section] = emblaApi;
		const updateIndex = () =>
			(carouselIndex[section] = emblaApi.selectedScrollSnap());
		updateIndex();
		emblaApi.on("select", updateIndex).on("reInit", updateIndex);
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
	<!-- the global Switch must stay OUTSIDE this aria-hidden box (focusable controls can't be aria-hidden) -->
	{@const section = sectionLetters[0].section}
	{@const activeIndex = carouselIndex[section] ?? 0}
	<!-- .stage is the carousel viewport and .track the part that slides (mobile only) -->
	<div
		class="stage"
		style="--stage-ratio: {stageRatioBySection.get(
			section
		)}; --letter-scale: {LETTER_SCALE}; --crop-hover-scale: {CROP_HOVER_SCALE}; --tallest-aspect: {tallestAspectBySection.get(
			section
		)};"
		aria-hidden="true"
		use:emblaCarouselSvelte={{ options: carouselOptions, plugins: [] }}
		onemblaInit={(event) => onCarouselInit(section, event)}
	>
		<div class="track">
			<div class="layer">
				<div class="layer-inner">
					{#each sectionLetters as letter, index (letter.id)}
						<div class="letter" style={letterStyle(letter, index)}>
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
			<div class="layer crops">
				<div class="layer-inner">
					{#each sectionLetters as letter, index (letter.id)}
						{@const { id, cx, cy, cw, cropW, cropH, text } = letter}
						<!-- the crop sits exactly over its spot on the letter: same box, rotation
					     and scale as the blurred letter below, positioned by the crop's
					     top-left corner + width as % of the letter (faves.csv) -->
						<div class="letter" style={letterStyle(letter, index)}>
							<figure
								class="crop"
								style="--cx: {cx}%; --cy: {cy}%; --cw: {cw}%; --cy-w: {(cy *
									letter.letterH) /
									letter.letterW}cqw; --zoom-origin: {cropZoomOrigin(
									letter,
									stageRatioBySection.get(section)
								)};"
							>
								<img
									src="assets/images/faves/cropped/{id}.jpg"
									alt=""
									width={cropW}
									height={cropH}
									loading="lazy"
									decoding="async"
								/>
								<!-- matches the same number in the text panel's quote list -->
								<span class="crop-number">{index + 1}</span>
								<!-- always rendered: mobile always shows it (below the letter);
								     desktop hides it unless the captions toggle is on -->
								<figcaption class:toggled-off={!showTranscripts}>
									{@html text}
								</figcaption>
							</figure>
						</div>
					{/each}
				</div>
			</div>
		</div>
	</div>

	<!-- tap alternative to swiping (WCAG 2.5.7); hidden on desktop where there's no carousel.
	     The letters are aria-hidden, so these are visual-only: screen readers get the
	     same text from the transcript list in the text panel. -->
	<div class="carousel-nav">
		<!-- same look as the hero's pause/play button (Animation.svelte): secondary + sm,
		     a filled 25px icon, and an sr-only text label -->
		<Button
			variant="secondary"
			size="sm"
			disabled={activeIndex === 0}
			onclick={() => carouselApis[section]?.scrollPrev()}
		>
			<svg
				viewBox="0 0 24 24"
				width="25"
				height="25"
				fill="currentColor"
				aria-hidden="true"
			>
				<!-- the play triangle, mirrored to point left -->
				<path d="M16 5v14L5 12z" />
			</svg>
			<span class="sr-only">{PREV_LABEL}</span>
		</Button>
		<span class="carousel-count"
			>{activeIndex + 1} of {sectionLetters.length}</span
		>
		<Button
			variant="secondary"
			size="sm"
			disabled={activeIndex === sectionLetters.length - 1}
			onclick={() => carouselApis[section]?.scrollNext()}
		>
			<svg
				viewBox="0 0 24 24"
				width="25"
				height="25"
				fill="currentColor"
				aria-hidden="true"
			>
				<!-- same triangle as the play icon -->
				<path d="M8 5v14l11-7z" />
			</svg>
			<span class="sr-only">{NEXT_LABEL}</span>
		</Button>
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
							<!-- numbered to match the badge on each crop (crop sections only; a single
							     plain letter has no crop to match). The badge text is the number screen
							     readers hear; role="list" because Safari drops list semantics when
							     list-style is none. -->
							<ol role="list">
								{#each transcriptLetters as letter, index (letter.id)}
									<!-- @HUMAN: [Copy] consider adding the writer's age (letter.age) here and on the caption. -->
									<li>
										{#if sectionLetters}
											<span class="crop-number">{index + 1}</span>
										{/if}
										<blockquote>{@html letter.text}</blockquote>
									</li>
								{/each}
							</ol>
						</details>
					</div>
				{/if}
			</div>

			<div
				class="view"
				class:centered={regularLetter}
				class:bottom={view === "Method"}
			>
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
				{:else if view === "Method"}
					<Method alt={viewAlt}></Method>
				{/if}
				<div class="grain"></div>
			</div>
		</div>

		<!-- @HUMAN: [Design] assumes the hero is the first section in copy.json -->
		<!-- {#if sectionIndex === 0}
			{@render controls()}
		{/if} -->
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

	details ol {
		list-style: none;
		padding: 0;
		margin: 0.5rem 0 0;
	}

	/* badge (when there is one) beside the quote, top-aligned */
	details li {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
	}

	details li + li {
		margin-top: 1rem;
	}

	details blockquote {
		flex: 1;
		max-width: 35rem;
		margin: 0 auto;
		padding: 0.5em 1em;
		background: var(--color-xmas-cream);
	}

	.text {
		padding: 1rem;
		max-width: 35rem;
		margin: 0 auto;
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

	/* view content pinned to the bottom and centered (e.g. Method's chimney);
	   .grain is absolutely positioned, so the flex layout ignores it */
	.view.bottom {
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: center;
		overflow: hidden;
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
		/* filter: drop-shadow(0.25rem 0.25rem 0.375rem rgba(0, 0, 0, 0.5)); */
		box-shadow: 0.25rem 0.25rem 0.375rem rgba(0, 0, 0, 0.5);
	}

	/* Mobile-first: by default the letters are a carousel, one letter at a time, still
	   rotated, with its crop sitting on top. The two layers flatten (display: contents)
	   so every letter becomes a grid item of .track; a blurred letter and its crop share
	   one column (--slide), and the crop comes later in the DOM so it paints on top.
	   Embla slides .track sideways. Desktop's free-form layout is in the media query below. */
	.stage {
		z-index: 2;
		position: relative;
		/* clip sideways (hides the other slides) but let long captions hang below */
		overflow-x: clip;
		overflow-y: visible;
	}

	.track {
		/* letters' offsetParent, so embla measures them relative to the track */
		position: relative;
		display: grid;
		grid-auto-columns: 100%;
		align-items: start;
		/* fixed room under the letters for the caption, so the stage height never changes
		   between slides. @HUMAN: [Mobile] 9rem fits the longest caption (~250 chars) at 14px. */
		--caption-space: 7rem;
		padding-block: 2rem calc(var(--caption-space) + 1rem);
		touch-action: pan-y pinch-zoom;
		cursor: grab;
	}

	.layer,
	.layer-inner {
		display: contents;
	}

	.letter {
		grid-row: 1;
		grid-column: var(--slide);
		justify-self: center;
		position: relative;
		/* @HUMAN: [Mobile] every letter gets the same width here (desktop uses each letter's --s) */
		width: min(85%, 30rem);
		/* reserves the letter's height before its image loads (sizes read at build time);
		   very tall letters are cut off at the bottom (MOBILE_MAX_ASPECT in the script) */
		aspect-ratio: var(--aspect-mobile);
		transform: rotate(var(--r));
		transform-origin: 50% 50%;
		/* lets the caption measure the letter's height (cqh) to un-rotate around its center */
		container-type: size;
	}

	.blurred {
		width: 100%;
		height: 100%;
		/* paper-colored placeholder: fills the letter's exact box (via .letter's aspect-ratio)
		   and casts the drop-shadow before the image loads, then the image paints over it */
		/* @HUMAN: [Design] placeholder color; pick something close to the average paper tone */
		background: var(--color-white);
		/* when the box is shorter than the letter (cut-off tall letters on mobile), keep the
		   top and crop away the bottom; a no-op when box and image share an aspect ratio */
		object-fit: cover;
		object-position: top;
		/* @HUMAN: [Perf] testing drop-shadow vs. the old box-shadow: 0 0 1rem rgba(0, 0, 0, 0.5) */
		/* filter: drop-shadow(0.25rem 0.25rem 0.375rem rgba(0, 0, 0, 0.5)); */
		box-shadow: 0.25rem 0.25rem 0.375rem rgba(0, 0, 0, 0.5);
	}

	/* the figure's box disappears so the crop and caption position against .letter:
	   the crop on its spot on the letter (top/left/width are % of the letter box, so it
	   scales and rotates with it), the caption hanging below the whole letter */
	.crop {
		display: contents;
	}

	.crop img {
		display: block;
		position: absolute;
		/* --cy is % of the FULL letter's height, but a cut-off letter's box is shorter, so
		   use the same distance expressed in letter widths (cqw), which cutting doesn't change */
		top: var(--cy-w);
		left: var(--cx);
		width: var(--cw);
		/* aspect ratio from the width/height attributes, so it covers exactly cw × ch */
		height: auto;
		border: 0.125rem solid var(--color-primary);
		/* border-radius: var(--radius-sm); */
		/* box-shadow: 0 0 0.5rem rgba(255, 255, 255, 0.5); */
	}

	/* Small number badge: on each crop's top-left corner, and beside the matching quote
	   in the text panel's list. @HUMAN: [Design] badge size/colors are a first pass. */
	.crop-number {
		display: inline-flex;
		display: none;
		justify-content: center;
		align-items: center;
		flex-shrink: 0;
		min-width: 1.5em;
		height: 1.5em;
		padding-inline: 0.25em;
		font-family: var(--font-form);
		font-size: var(--12px);
		font-variant-numeric: tabular-nums;
		line-height: 1;
		background: var(--color-primary);
		color: var(--color-bg);
	}

	/* on the crop: pinned to its top-left corner (same top/left as the crop image on
	   mobile, where the figure's box is flattened; desktop resets this below) */
	.crop .crop-number {
		position: absolute;
		top: var(--cy-w);
		left: var(--cx);
		z-index: 1;
	}

	/* @HUMAN: [Design] caption type is a first pass — overrides the global uppercase figcaption. */
	.crop figcaption {
		position: absolute;
		/* bottom-aligned across slides: the caption's bottom edge sits at the bottom of the
		   caption space, measured from the top of this letter. The tallest letter is
		   --tallest-aspect × the slide width tall (100cqw = this letter's width; all slides
		   share it), so every caption lands at the same spot, right above the buttons. */
		--caption-bottom: calc(
			var(--tallest-aspect) * 100cqw + var(--caption-space)
		);
		top: var(--caption-bottom);
		left: 0;
		right: 0;
		/* undo the letter's tilt around the LETTER's center (50cqh down from its top), not the
		   caption's own, which cancels the rotation exactly: the caption sits straight and
		   centered under the letter. translateY(-100%) then lifts it so its bottom is at the line. */
		transform-origin: 50% calc(50cqh - var(--caption-bottom));
		transform: rotate(calc(var(--r) * -1)) translateY(-100%);
		margin: 0;
		padding: 0.5rem;
		font-family: var(--font-form);
		font-size: var(--12px);
		line-height: 1.125;
		text-transform: none;
		/* background: var(--color-xmas-red); */
		/* color: var(--color-bg); */
		/* border-radius: var(--radius-sm); */
		border: 0.125rem solid var(--color-primary);
	}

	/* prev/next + counter under the carousel */
	.carousel-nav {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 1rem;
		padding-bottom: 1rem;
		font-family: var(--font-form);
		font-size: var(--14px);
		font-variant-numeric: tabular-nums;
	}

	/* Desktop: no carousel. Letters are laid out free-form at their letters.csv positions,
	   stacked in two absolutely-positioned layers (blurred below, crops above). */
	@media screen and (min-width: 1000px) {
		.stage {
			overflow: hidden;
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

		/* plain wrapper; static so the layers position against .stage */
		.track {
			position: static;
			display: block;
			padding: 0;
			cursor: auto;
		}

		.layer {
			display: block;
		}

		/* both layers' inners are positioned against .stage with the same top offset,
		   so the crops layer lines up exactly with the blurred layer below it */
		.layer-inner {
			display: block;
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
			position: absolute;
			transform: rotate(var(--r)) translateX(-50%);
			margin-top: var(--y);
			margin-left: var(--x);
			/* undo the carousel's justify-self: center. Browsers also apply it to absolutely
			   positioned boxes, which would pull every letter toward the middle of the layer */
			justify-self: auto;
			/* full, uncut letter on desktop */
			aspect-ratio: var(--aspect);
			container-type: normal;
		}

		/* the crop is a real box again, sitting on its spot with the caption under the image */
		.crop {
			display: block;
			position: absolute;
			top: var(--cy);
			left: var(--cx);
			width: var(--cw);
			margin: 0;
			background: var(--color-bg);
			/* box-shadow, not filter: drop-shadow — a filter on a transformed box rasterizes it as
			   one layer that browsers (esp. Safari) don't always repaint when the caption changes. */
			box-shadow: 0 0 0.5rem 0.5rem rgba(255, 255, 255, 1);
			border: 0.25rem solid var(--color-primary);
			/* border-radius: var(--radius-sm); */
		}

		/* .crop is a real positioned box here, so the badge sits in its own corner */
		.crop .crop-number {
			top: 0;
			left: 0;
		}

		.crop img {
			position: static;
			width: 100%;
			border: 0;
			border-radius: 0;
			box-shadow: none;
		}

		.crop figcaption {
			position: static;
			transform: none;
			margin-top: 1rem;
			border-top: 4px solid var(--color-primary);
		}

		/* captions follow the "Show captions" toggle */
		.crop figcaption.toggled-off {
			display: none;
		}

		.carousel-nav {
			display: none;
		}
	}

	/* @HUMAN: [Design] EXPERIMENTAL: hovering a crop scales it up. Desktop + mouse only
	   (touch screens have no real hover). Delete this whole block to remove it. */
	@media screen and (min-width: 1000px) and (hover: hover) {
		.crop {
			/* --crop-hover-scale (on .stage) and --zoom-origin (per crop) come from the script,
			   so crops near an edge grow away from it instead of getting cut off */
			transform-origin: var(--zoom-origin, center);
			transition: scale 0.2s ease;
		}

		.crop:hover {
			scale: var(--crop-hover-scale);
			transition-delay: 150ms;
		}

		/* each letter is its own stacking context, so lift the whole hovered letter above
		   its siblings; otherwise letters later in the layer would cover the enlarged crop */
		.crops .letter:has(.crop:hover) {
			z-index: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.crop {
			transition: none;
		}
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
		.section:nth-last-child(2) .view {
			background: var(--color-white);
			overflow-x: clip;
			overflow-y: visible;
		}
		.section:first-child .view::before {
			pointer-events: none;
			z-index: 5;
			content: "";
			position: absolute;
			height: 4rem;
			width: 100%;
			bottom: -1rem;
			background: var(--color-bg-red);
			transform: rotate(1deg);
			box-shadow: 0 4px 4px rgba(0, 0, 0, 0.5);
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
		.extra-paper {
			pointer-events: none;
			z-index: 1;
			position: relative;
			background: var(--color-bg-red-shadow);
			width: 100%;
			height: 2rem;
			margin-top: 2rem;
			box-shadow: 0 4px 4px rgba(0, 0, 0, 0.5);
		}
		.extra-paper.doodles {
			transform: rotate(-0.5deg);
			z-index: 0;
		}
		.extra-paper.doodles.top {
			margin-top: -1rem;
			box-shadow:
				0 -4px 4px rgba(0, 0, 0, 0.3),
				inset 0px -4px 4px rgba(0, 0, 0, 0.5);
		}
		.extra-paper.doodles.bottom {
			margin-top: 0;
			margin-bottom: -1rem;
			z-index: 2;
			box-shadow:
				0 4px 4px rgba(0, 0, 0, 0.3),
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
			padding-top: 6rem;
		}
	}
</style>
