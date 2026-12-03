<script>
	/*
	Heatmap drawn as a real <table>: one row per category, one column per group,
	each cell shaded by its percent and labeled with the rounded number.
	Screen readers get row/column headers for every cell, so the table doubles as
	the chart's data-table alternative.

	usage:
	<HeatmapTable
		caption="What kids ask for, by age"
		description="Optional subtitle under the caption"
		columnName="Age"        // visible in the corner ("Age →") + read before each column header
		rowName="Category"      // screen-reader-only name for the row headers
		columns={[{ key: 6, label: "6" }, ...]}
		rows={[{ label: "Dolls", values: [12.3, 10.1, ...] }, ...]}  // values = percents, same order as columns
	/>

	Or split rows into titled sections (same columns + one shared color scale, so shades compare across groups):
		groups={[{ title: "Toys", rows: [...] }, { title: "Non-toys", rows: [...] }]}

	Per-column options (all optional):
		color:  "sequential" (default, white → END_COLOR), "diverging" (negative → white → positive,
		        centered on 0), or "none" (plain number, no fill)
		format: (value) => string for the cell label (default: rounded number)
		unit:   screen-reader-only text after each value (default "%")
	e.g. { key: "gap", label: "Gap", color: "diverging", format: (d) => ..., unit: " points" }
	*/
	import {
		max,
		scaleSequential,
		scaleDiverging,
		interpolateLab,
		piecewise,
		lab
	} from "d3";
	import variables from "$data/variables.json";

	const {
		caption,
		description = "",
		columnName,
		rowName = "Category",
		columns,
		rows = [],
		groups = [{ title: "", rows }]
	} = $props();

	// unique per instance so several heatmaps can share a page
	const captionId = $props.id();

	// The scroll box only needs a Tab stop (so keyboard users can scroll it) when the
	// table is actually wider than the box, i.e. on narrow screens. On desktop it'd be
	// an extra, useless Tab stop.
	let scrollBoxWidth = $state(0);
	let tableWidth = $state(0);
	const isScrollable = $derived(tableWidth > scrollBoxWidth);

	// @HUMAN: [Design] swap any of these for other tokens in properties/color.json.
	const END_COLOR = variables.color["xmas-green"];
	const DIVERGING_NEGATIVE_COLOR = variables.color["xmas-red"];
	const DIVERGING_POSITIVE_COLOR = variables.color["xmas-green"];

	const colorModeOf = (column) => column.color ?? "sequential";
	const allRows = $derived(groups.flatMap((group) => group.rows));

	// Every value in columns of the given color mode, across all groups, so each scale's
	// domain only covers the columns it actually colors.
	const valuesForMode = (mode) =>
		allRows.flatMap((row) =>
			row.values.filter((_, i) => colorModeOf(columns[i]) === mode)
		);

	// Single-hue scale: 0% is white, the single largest value is the full end color.
	// Interpolated in Lab so the steps look perceptually even.
	// Shared across every group so a shade means the same percent in each section.
	const maxSequentialValue = $derived(max(valuesForMode("sequential")));
	const sequentialScale = $derived(
		scaleSequential(interpolateLab("white", END_COLOR)).domain([
			0,
			maxSequentialValue
		])
	);

	// Diverging scale centered on 0, symmetric so equal distances from 0 get equal intensity
	// on either side (the biggest gap in either direction gets full color).
	const maxDivergingMagnitude = $derived(
		max(valuesForMode("diverging"), (value) => Math.abs(value))
	);
	const divergingScale = $derived(
		scaleDiverging(
			piecewise(interpolateLab, [
				DIVERGING_NEGATIVE_COLOR,
				"white",
				DIVERGING_POSITIVE_COLOR
			])
		).domain([-maxDivergingMagnitude, 0, maxDivergingMagnitude])
	);

	// Fill for one cell based on its column's color mode (null = no fill).
	const cellColor = (value, column) => {
		const mode = colorModeOf(column);
		if (mode === "sequential") return sequentialScale(value);
		if (mode === "diverging") return divergingScale(value);
		return null;
	};

	// Flip label text to white on dark fills. Lab lightness 50 is roughly where white text
	// starts out-contrasting black, so this holds even if the colors change.
	const needsLightText = (fill) => fill !== null && lab(fill).l < 50;
</script>

<figure>
	<figcaption id={captionId}>
		<span class="caption">{caption}</span>
		{#if description}<span class="description">{description}</span>{/if}
	</figcaption>

	<!-- tabindex makes the scroll area keyboard-scrollable, only when it actually scrolls -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="scroll"
		tabindex={isScrollable ? 0 : undefined}
		role="region"
		aria-labelledby={captionId}
		bind:clientWidth={scrollBoxWidth}
	>
		<table bind:offsetWidth={tableWidth}>
			<!-- equal percent widths on the data columns: in an auto-layout table they split the
			     space evenly, and the label column (no width) shrinks to fit its nowrap text -->
			<colgroup>
				<col />
				{#each columns as column (column.key)}
					<col style:width="{100 / columns.length}%" />
				{/each}
			</colgroup>
			<thead>
				<tr>
					<th scope="col" class="corner">
						<span class="sr-only">{rowName}</span>
						<span aria-hidden="true">{columnName} →</span>
					</th>
					{#each columns as column (column.key)}
						<th scope="col" class="column">
							<span class="sr-only">{columnName}</span>
							{column.label}
						</th>
					{/each}
				</tr>
			</thead>
			{#each groups as group, groupIndex (group.title)}
				<tbody>
					{#if group.title}
						<tr>
							<th scope="rowgroup" colspan={columns.length + 1} class="group">
								{group.title}
							</th>
						</tr>
					{/if}
					{#each group.rows as row, rowIndex (row.label)}
						<tr>
							<th scope="row" class="row">{row.label}</th>
							{#each row.values as value, i}
								{@const column = columns[i]}
								{@const fill = cellColor(value, column)}
								<!-- only the very first cell shows its unit visibly ("12%"), so readers
								     learn the unit once without cluttering every cell -->
								{@const showUnit =
									groupIndex === 0 && rowIndex === 0 && i === 0}
								<td
									style:background-color={fill}
									class:light-text={needsLightText(fill)}
								>
									{column.format
										? column.format(value)
										: Math.round(value)}<span class:sr-only={!showUnit}
										>{column.unit ?? "%"}</span
									>
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			{/each}
		</table>
	</div>
</figure>

<style>
	figure {
		margin: 2rem 0;
	}

	figcaption {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		margin-bottom: 1rem;
		font-size: var(--14px);
		line-height: 1.125;
	}

	.caption {
		font-weight: bold;
	}

	/* @HUMAN: [Design] description styling matches BarChart's */
	.description {
		/* font-size: var(--12px); */
		opacity: 0.8;
		text-transform: none;
	}

	/* on narrow screens the grid scrolls sideways instead of shrinking cells below a readable size */
	.scroll {
		overflow-x: auto;
	}

	.scroll:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	table {
		width: 100%;
		/* reset.css sets fixed layout (equal-width columns), which squeezes the row names;
		auto lets the label column size to its longest category */
		table-layout: auto;
		border-collapse: separate;
		/* 1px gap between cells so neighbours with similar shades stay distinguishable */
		border-spacing: 1px;
		font-variant-numeric: tabular-nums;
	}

	th,
	td {
		padding: 0.25rem;
		text-align: center;
		font-weight: normal;
		line-height: 1;
		vertical-align: middle;
	}

	/* @HUMAN: [Design] header sizes match BarChart's 12px labels */
	.column,
	.corner,
	.row {
		font-size: 11px;
		vertical-align: middle;
	}

	.corner {
		text-align: left;
		white-space: nowrap;
	}

	/* row names stay pinned while the cells scroll on mobile */
	.row {
		position: sticky;
		left: 0;
		text-align: left;
		white-space: nowrap;
		padding-right: 0.5rem;
		/* @HUMAN: [Design] match this to the page background so scrolled cells hide behind it */
		background: var(--color-bg, var(--color-white));
	}

	/* section title row (e.g. "Toys") */
	.group {
		text-align: left;
		font-weight: bold;
		padding-top: 1.5rem;
		padding-bottom: 0.5rem;
	}

	tbody:first-of-type .group {
		padding-top: 0.5rem;
	}

	td {
		/* keeps cells at least ~2 digits wide so labels never collide */
		min-width: 2.5ch;
		height: 1.5rem;
		color: var(--color-black);
		font-size: var(--12px);
	}

	td.light-text {
		color: var(--color-white);
	}

	/* forced-colors drops the inline backgrounds; borders keep the grid readable */
	@media (forced-colors: active) {
		td {
			border: 1px solid CanvasText;
		}
	}

	@media only screen and (min-width: 400px) {
		.column,
		.corner,
		.row {
			font-size: var(--12px);
		}
	}
</style>
