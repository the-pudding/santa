<script>
	import { rollup, sum } from "d3";
	import HeatmapTable from "$components/charts/HeatmapTable.svelte";
	// @HUMAN: [Data] evidence-by-age.csv is currently missing from src/data; restore it before using this chart.
	import rawData from "$data/evidence-by-age.csv";

	// @HUMAN: [Copy] caption + description are hardcoded; move to copy.json if they need editing.
	const caption = "What kids cite as “Nice List” evidence, by age";
	const description =
		"Each column adds up to about 100%. Darker cells mean a bigger share of that age’s evidence.";

	const threshold = 18;

	const data = rawData.map((d) => ({
		age: +d.age,
		category: d.category,
		count: +d.count
	}));

	// Columns: every age in the data, ascending. The last one (18) already holds
	// everyone 18 and older, so it's just relabeled "18+".
	const ages = [...new Set(data.map((d) => d.age))].sort((a, b) => a - b);
	const columns = ages.map((age) => ({
		key: age,
		label: age >= threshold ? `${threshold}+` : `${age}`
	}));

	// Rows: categories ordered by total count across all ages (most common on top).
	const totalByCategory = rollup(
		data,
		(rows) => sum(rows, (d) => d.count),
		(d) => d.category
	);
	const categories = [...totalByCategory.keys()].sort(
		(a, b) => totalByCategory.get(b) - totalByCategory.get(a)
	);

	// "helping_family" -> "Helping family"
	// @HUMAN: [Copy] swap in hand-written category names if these read awkwardly.
	const categoryLabel = (category) => {
		const words = category.replaceAll("_", " ");
		return words[0].toUpperCase() + words.slice(1);
	};

	// Percent = a category's share of all evidence mentions for that age, so each column sums to 100.
	// Missing age/category combos count as 0%.
	// @HUMAN: [Data] this is share of mentions, not share of letters.
	const totalByAge = rollup(
		data,
		(rows) => sum(rows, (d) => d.count),
		(d) => d.age
	);
	const countLookup = new Map(data.map((d) => [`${d.age}|${d.category}`, d.count]));
	const rows = categories.map((category) => ({
		label: categoryLabel(category),
		values: ages.map(
			(age) =>
				((countLookup.get(`${age}|${category}`) ?? 0) / totalByAge.get(age)) * 100
		)
	}));
</script>

<HeatmapTable {caption} {description} columnName="Age" {columns} {rows} />
