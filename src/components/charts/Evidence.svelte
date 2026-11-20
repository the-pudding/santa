<script>
	import { sum, format } from "d3";
	import BarChart from "$components/charts/BarChart.svelte";
	import rawData from "$data/evidence.csv";

	const countCol = "quotes";
	const data = rawData.map((d) => ({
		category: d.category,
		count: +d[countCol]
	}));
	const total = sum(data, (d) => d.count);

	// "helping_family" -> "Helping family"
	// @HUMAN: [Copy] swap in hand-written category names if these read awkwardly.
	const categoryLabel = (category) => {
		const words = category.replaceAll("_", " ");
		return words[0].toUpperCase() + words.slice(1);
	};

	// One bar per category, most common on top.
	const bars = data
		.toSorted((a, b) => b.count - a.count)
		.map((d) => ({ label: categoryLabel(d.category), value: d.count }));

	// @HUMAN: [Data] confirm whether counts are letters or mentions (a letter may cite several categories).
	const caption = `Categories of “Nice List” evidence across ${format(",")(total)} mentions`;
	const description = "From letters written by kids ages 6-18";
</script>

<BarChart
	{caption}
	{bars}
	{description}
	ariaLabel="Number of mentions by category of “Nice List” evidence"
	unit="mentions"
/>
