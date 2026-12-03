<script>
	import { max, ascending, scaleLinear } from "d3";
	import rawData from "$data/christmas-spellings.csv";

	const data = rawData.map((d) => ({ label: d.id, count: +d.letters }));

	// data.sort((a, b) => ascending(a.label, b.label));
	const maxCount = max(data, (d) => d.count);
	const fontSizes = [12, 36];
	// const scale = scaleLinear().domain([1, maxCount]).range(fontSizes);

	// function getFontSize(count) {
	// 	if (count > 100) return 36;
	// 	if (count > 50) return 24;
	// 	if (count > 20) return 18;
	// 	if (count > 10) return 14;
	// 	return 12;
	// }
</script>

<figure>
	<figcaption>
		{data.length} ways to misspell “Christmas” in order of frequency
	</figcaption>
	<div class="chart">
		{#each data as { label, count }}
			<!-- {@const fs = getFontSize(count)} -->
			<div class="item">
				<span class="label">{label}</span>
			</div>
		{/each}
	</div>
</figure>

<style>
	figure {
		margin: 2rem 0;
	}

	figcaption {
		font-size: var(--14px);
		line-height: 1.125;
		font-weight: bold;
	}

	.chart {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
	}

	.item {
		margin-right: 0.25rem;
		line-height: 1;
	}

	/* small dot separating each misspelling from the next */
	/* @HUMAN: [Design] tweak dot size / color / spacing to taste */
	.item::after {
		content: "";
		display: inline-block;
		width: 0.25rem;
		height: 0.25rem;
		margin-left: 0.25rem;
		border-radius: 50%;
		background: #aaa;
		vertical-align: middle;
	}

	/* no trailing dot after the last item */
	.item:last-child::after {
		display: none;
	}

	.label {
		display: inline-block;
		line-height: 1;
		/* background: #eee; */
		/* padding: 0.25rem; */
		font-size: var(--12px);
		color: var(--color-focus);
	}

	@media only screen and (max-width: 1000px) {
		.item {
			line-height: 1.125;
		}
	}
</style>
