<script>
	import { sum, max, format } from "d3";
	import rawData from "$data/age.csv";

	const threshold = 18;
	const maxHeight = 200;
	const data = rawData.map((d) => ({ age: +d.age, count: +d.count }));
	const total = sum(data, (d) => d.count);

	// combine anyone over threshold and sum their counts
	const overThreshold = sum(
		data.filter((d) => d.age > threshold),
		(d) => d.count
	);
	const underThreshold = data.filter((d) => d.age < threshold);
	const joined = [
		...underThreshold,
		{ age: `${threshold}+`, count: overThreshold }
	];

	const maxCount = max(joined, (d) => d.count);
</script>

<figure>
	<figcaption>
		Age distribution of the {format(",")(total)} letters with a writer age
	</figcaption>
	<div class="chart">
		{#each joined as item}
			{@const w = item.count / maxCount}
			{@const width = `${format(".1%")(w)}`}
			<div class="row">
				<span class="label">{item.age}</span>
				<span class="bar" style:width></span>
			</div>
		{/each}
	</div>
</figure>

<style>
	.chart {
		display: flex;
		flex-direction: column;
		font-size: var(--16px);
		gap: 0.5rem;
	}
	.row {
		display: flex;
		height: 1.5rem;
	}
	.label {
		width: 3ch;
		text-align: right;
		margin-right: 0.5rem;
	}
	.bar {
		height: 100%;
		display: block;
		background: currentColor;
	}
</style>
