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
		Categories of “Nice List” evidence in letters that included an age
	</figcaption>
</figure>
