<script>
	import { sum, format } from "d3";
	import BarChart from "$components/charts/BarChart.svelte";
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
	const bars = [
		...data
			.filter((d) => d.age < threshold)
			.map((d) => ({
				label: d.age === 0 ? "< 1" : `${d.age}`,
				value: d.count
			})),
		{ label: `${threshold}+`, value: countAtOrOverThreshold }
	];

	const caption = `Age distribution across ${format(",")(total)} recipients`;
	const description = "From letters that included an age";
</script>

<BarChart
	{caption}
	{description}
	{bars}
	ariaLabel="Number of letters by writer's age"
	labelPrefix="Age"
	unit="letters"
/>
