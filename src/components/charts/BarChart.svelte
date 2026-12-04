<script>
	/*
	Horizontal bar chart: one row per bar, label on the left, bar + count on the right.
	By default only the longest bar shows its count on screen (as a scale reference);
	pass showAllValues to label every bar. Every count is read out to screen readers either way.

	usage:
	<BarChart
		caption="Age distribution across 12,345 letters"
		description="Optional subtitle under the caption"
		ariaLabel="Number of letters by writer's age"
		bars={[{ label: "4", value: 3921 }, ...]}
		labelPrefix="Age"   // optional, screen-reader-only text before each label
		unit="letters"      // optional, screen-reader-only text after each count
		formatValue={(d) => `${Math.round(d)}%`}  // optional, defaults to "3,921"
		showAllValues       // optional, label every bar on screen (default: longest bar only)
	/>
	*/
	import { max, format } from "d3";

	const {
		caption,
		description = "",
		ariaLabel,
		bars,
		labelPrefix = "",
		unit = "",
		formatValue = format(","),
		showAllValues = false
	} = $props();

	const maxValue = $derived(max(bars, (d) => d.value));
	const toPercent = format(".2%");
</script>

<figure>
	<!-- caption + optional description live together in figcaption so screen readers get both -->
	<figcaption>
		<span class="caption">{caption}</span>
		{#if description}<span class="description">{description}</span>{/if}
	</figcaption>

	<!-- one list item per bar; screen readers hear e.g. "Age 4: 3,921 letters" -->
	<ol class="chart" aria-label={ariaLabel}>
		{#each bars as bar}
			<li class="row">
				<span class="label">
					{#if labelPrefix}<span class="sr-only">{labelPrefix}</span>{/if}
					{bar.label}<span class="sr-only">:</span>
				</span>
				<span class="track">
					<span
						class="bar"
						aria-hidden="true"
						style:width={toPercent(bar.value / maxValue)}
					></span>
					<span
						class="count"
						class:sr-only={!showAllValues && bar.value !== maxValue}
					>
						{formatValue(bar.value)}{#if unit}<span class="sr-only">
								{unit}</span
							>{/if}
					</span>
				</span>
			</li>
		{/each}
	</ol>
</figure>

<style>
	figure {
		/* @HUMAN: [Design] bar color; passes 3:1 on the cream background */
		margin: 2rem 0;
		--bar-color: var(--color-secondary);
	}

	figcaption {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: var(--14px);
		line-height: 1.125;
	}

	.caption {
		font-weight: bold;
	}

	/* @HUMAN: [Design] description styling is a starting point */
	.description {
		font-size: var(--12px);
		text-transform: none;
		opacity: 0.8;
	}

	/* label column sizes to the longest label ("18+" or "Helping family");
	   each row uses subgrid so every bar starts at the same x */
	.chart {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: max-content 1fr;
		column-gap: 0.5rem;
		row-gap: 0.25rem;
	}

	/* min-height (not height) so rows grow instead of overlapping when readers
	   increase line-height / letter-spacing (WCAG 1.4.12) */
	.row {
		grid-column: 1 / -1;
		display: grid;
		grid-template-columns: subgrid;
		align-items: center;
		min-height: 0.85rem;
		/* keeps the text line box (and so the bar) inside the 1rem row; the inherited
		   1.4 line-height made bars ~20px tall and they swallowed the row gap */
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}

	.label {
		text-align: right;
		font-size: var(--12px);
	}

	/* bar widths are % of the track; the right margin reserves room so the
	   longest bar's count still fits without overflowing the figure */
	.track {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		align-self: stretch;
		margin-right: 6ch;
	}

	.bar {
		flex-shrink: 0;
		/* fills the row's height, whatever it grows to */
		align-self: stretch;
		background: var(--bar-color);
	}

	.count {
		white-space: nowrap;
		font-size: var(--12px);
	}

	@media (forced-colors: active) {
		.bar {
			background: CanvasText;
		}
	}
</style>
