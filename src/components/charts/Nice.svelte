<script>
	import { max, format, descending } from "d3";
	import rawData from "$data/nicenaughty.csv";

	// @HUMAN: [Copy] chart labels are hardcoded (like Age.svelte); move to copy.json if they need editing.
	const CAPTION = `Self-reported nice vs. naughty data from ${rawData.length} letters`;
	const NICE_LABEL = "Nice %";
	const NAUGHTY_LABEL = "Naughty %";
	const NOTE = "Note: Some percents add up to over 100 because math is hard!";

	const data = rawData.map((d) => ({ nice: +d.nice, naughty: +d.naughty }));
	data.sort((a, b) => descending(a.nice, b.nice));

	// Bars are scaled to the largest nice + naughty total rather than to 100,
	// because a few writers' numbers add up to more than 100 (e.g. 85 + 25).
	// @HUMAN: [Data] if you'd rather normalize every row to 100%, divide by (nice + naughty) instead.
	const maxTotal = max(data, (d) => d.nice + d.naughty);
	const toPercent = format(".2%");
	const formatValue = format(",~");
</script>

<figure>
	<figcaption>{CAPTION}</figcaption>

	<!-- column headers double as the color legend (text + position, not color alone) -->
	<div class="legend" aria-hidden="true">
		<span class="nice">{NICE_LABEL}</span>
		<span class="naughty">{NAUGHTY_LABEL}</span>
	</div>

	<!-- one list item per letter; screen readers hear e.g. "90 nice, 10 naughty" -->
	<ol
		class="chart"
		aria-label="{CAPTION}, one row per letter, sorted most nice first"
	>
		{#each data as row, i}
			<li class="row">
				<span class="value">
					{formatValue(row.nice)}<span class="sr-only">
						{NICE_LABEL.toLowerCase()},</span
					>
				</span>
				<span class="bar" aria-hidden="true">
					<span
						class="segment nice"
						style:width={toPercent(row.nice / maxTotal)}
					></span>
					<span
						class="segment naughty"
						style:width={toPercent(row.naughty / maxTotal)}
					></span>
				</span>
				<span class="value">
					{formatValue(row.naughty)}<span class="sr-only">
						{NAUGHTY_LABEL.toLowerCase()}</span
					>
				</span>
			</li>
		{/each}
	</ol>

	<p class="note">{NOTE}</p>
</figure>

<style>
	figure {
		/* @HUMAN: [Design] swap these if the palette changes; both pass 3:1 on the cream background.
		   xmas-red and xmas-green have the SAME luminance (1:1), so pick colors that also
		   differ in lightness for grayscale / red-green colorblind readers. */
		--nice-color: var(--color-secondary);
		--naughty-color: var(--color-primary);
		margin: 2rem 0;
		width: 100%;
	}

	figcaption {
		font-size: var(--14px);
		font-weight: bold;
		line-height: 1.125;
	}

	.legend {
		display: grid;
		grid-template-columns: 1fr 1fr;
		margin: 0.5rem 0 0.25rem;
		font-size: var(--12px);
		font-weight: bold;
		/* indent to line up with the bar column */
		padding: 0;
	}

	.legend .naughty {
		text-align: right;
	}

	.legend .nice {
		color: var(--nice-color);
	}

	.legend .naughty {
		color: var(--naughty-color);
	}

	.chart {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	/* nice value | stacked bar | naughty value */
	/* min-height (not height) so rows grow instead of overlapping when readers
	   increase line-height / letter-spacing (WCAG 1.4.12) */
	.row {
		display: grid;
		grid-template-columns: 5ch 1fr 5ch;
		align-items: center;
		min-height: 0.85rem;
		/* keeps the text line box (and so the bar) inside the row, matching BarChart */
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.value {
		font-size: var(--12px);
	}

	.note {
		margin: 1rem 0 0;
		font-size: var(--12px);
		font-style: italic;
	}

	.value:first-child {
		text-align: right;
		padding-right: 0.5rem;
	}

	.value:last-child {
		padding-left: 0.5rem;
	}

	.bar {
		display: flex;
		/* fills the row's height, whatever it grows to */
		align-self: stretch;
		/* 1px seam between the two segments so they stay distinct */
		gap: 1px;
	}

	.segment {
		display: block;
	}

	.segment.nice {
		background: var(--nice-color);
	}

	.segment.naughty {
		background: var(--naughty-color);
	}

	/* keep the bars visible in Windows High Contrast / forced-colors mode */
	@media (forced-colors: active) {
		.segment.nice {
			background: CanvasText;
		}
		.segment.naughty {
			background: Canvas;
			outline: 1px solid CanvasText;
			outline-offset: -1px;
		}
	}
</style>
