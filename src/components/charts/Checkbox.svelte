<script>
	import { sum, format } from "d3";
	import rawData from "$data/checkbox.csv";

	// @HUMAN: [Copy] caption + labels are hardcoded; move to copy.json if they need editing.
	const data = rawData.map((d) => ({ label: d.label, count: +d.count }));
	const total = sum(data, (d) => d.count);
	const caption = `Which box writers checked, across ${format(",")(total)} letters`;

	const formatCount = format(",");
	const formatShare = format(".0%");
	const toPercent = format(".2%");

	// maps each csv label to a CSS class for its color/pattern
	const classByLabel = {
		nice: "nice",
		naughty: "naughty",
		"naughty + nice": "both"
	};
</script>

<figure>
	<figcaption>{caption}</figcaption>

	<!-- decorative: the list below carries the same numbers for everyone -->
	<div class="bar" aria-hidden="true">
		{#each data as item}
			<span
				class="segment {classByLabel[item.label]}"
				style:width={toPercent(item.count / total)}
			></span>
		{/each}
	</div>

	<!-- legend doubles as the data table: swatch + label + count + share -->
	<ul class="legend">
		{#each data as item}
			<li>
				<span class="swatch {classByLabel[item.label]}" aria-hidden="true"></span>
				<span class="label">{item.label}</span>
				<span class="value">
					{formatCount(item.count)} ({formatShare(item.count / total)})
				</span>
			</li>
		{/each}
	</ul>
</figure>

<style>
	figure {
		/* @HUMAN: [Design] colors match Nice.svelte; "both" is striped so it isn't color-only */
		--nice-color: var(--color-secondary);
		--naughty-color: var(--color-primary);
		font-size: var(--14px);
	}

	.bar {
		display: flex;
		/* 1px seam between segments so they stay distinct */
		gap: 1px;
		height: 1.5rem;
		margin-top: 0.5rem;
	}

	.nice {
		background: var(--nice-color);
	}

	.naughty {
		background: var(--naughty-color);
	}

	/* diagonal stripes of both colors = "naughty + nice" */
	.both {
		background: repeating-linear-gradient(
			45deg,
			var(--nice-color) 0 0.25rem,
			var(--naughty-color) 0.25rem 0.5rem
		);
	}

	.legend {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
	}

	.legend li {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}

	.swatch {
		width: 0.75rem;
		height: 0.75rem;
		flex-shrink: 0;
	}

	.label {
		text-transform: capitalize;
		font-weight: bold;
	}

	.value {
		font-variant-numeric: tabular-nums;
	}

	/* keep segments + swatches distinguishable in Windows High Contrast */
	@media (forced-colors: active) {
		.nice {
			background: CanvasText;
		}
		.naughty {
			background: Canvas;
			outline: 1px solid CanvasText;
			outline-offset: -1px;
		}
		.both {
			background: repeating-linear-gradient(
				45deg,
				CanvasText 0 0.25rem,
				Canvas 0.25rem 0.5rem
			);
			outline: 1px solid CanvasText;
			outline-offset: -1px;
		}
	}
</style>
