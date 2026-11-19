<script>
	import { sum, max, format } from "d3";
	import rawData from "$data/age.csv";

	// @HUMAN: [Copy] caption is hardcoded; move to copy.json if it needs editing.
	const threshold = 18;
	const data = rawData.map((d) => ({ age: +d.age, count: +d.count }));
	const total = sum(data, (d) => d.count);

	// One bar per age under the threshold, plus a single combined bar for
	// everyone at or above it (the adult tail is long and very sparse).
	// @HUMAN: [Data] age 0 has 1,748 letters; check whether that's real or a missing-age placeholder.
	const countAtOrOverThreshold = sum(
		data.filter((d) => d.age >= threshold),
		(d) => d.count
	);
	const bins = [
		...data.filter((d) => d.age < threshold),
		{ age: `${threshold}+`, count: countAtOrOverThreshold }
	];

	const maxCount = max(bins, (d) => d.count);
	const formatCount = format(",");
	const toPercent = format(".2%");

	const caption = `Age distribution across the ${formatCount(total)} letters that included an age`;
</script>

<figure>
	<figcaption>{caption}</figcaption>

	<!-- one list item per age; screen readers hear e.g. "Age 4: 3,921 letters" -->
	<ol class="chart" aria-label="Number of letters by writer's age">
		{#each bins as bin}
			{@const binLabel = bin.age === 0 ? "< 1" : bin.age}
			<li class="row">
				<span class="label"
					><span class="sr-only">Age</span>
					{binLabel}<span class="sr-only">:</span></span
				>
				<span class="track">
					<span
						class="bar"
						aria-hidden="true"
						style:width={toPercent(bin.count / maxCount)}
					></span>
					<!-- only the tallest bar shows its count on screen (as a scale reference);
					     every count is still read out to screen readers -->
					<span class="count" class:sr-only={bin.count !== maxCount}>
						{formatCount(bin.count)}<span class="sr-only"> letters</span>
					</span>
				</span>
			</li>
		{/each}
	</ol>
</figure>

<style>
	figure {
		/* @HUMAN: [Design] bar color; passes 3:1 on the cream background */
		--bar-color: var(--color-secondary);
		font-size: var(--14px);
	}

	.chart {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	/* age label | track (bar with its count right after the bar's end) */
	.row {
		display: grid;
		grid-template-columns: 3ch 1fr;
		column-gap: 0.5rem;
		align-items: center;
		height: 1rem;
		font-variant-numeric: tabular-nums;
	}

	.label {
		text-align: right;
	}

	/* bar widths are % of the track; the right margin reserves room so the
	   longest bar's count still fits without overflowing the figure */
	.track {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		height: 100%;
		margin-right: 6ch;
	}

	.bar {
		flex-shrink: 0;
		height: 100%;
		background: var(--bar-color);
	}

	.count {
		white-space: nowrap;
	}

	@media (forced-colors: active) {
		.bar {
			background: CanvasText;
		}
	}
</style>
