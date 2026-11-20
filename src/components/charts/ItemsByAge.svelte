<script>
	import { rollup, sum, format } from "d3";
	import HeatmapTable from "$components/charts/HeatmapTable.svelte";
	import rawData from "$data/items-by-age.csv";
	import lettersByAgeRaw from "$data/items-letters-by-age.csv";

	const exclude = [
		"Experiences",
		"Intangible Wishes",
		"Infant/Toddler/Preschool",
		"Other / Unclear",
		"Pets"
	];
	const merge = { "Youth Electronics": "Tech & Devices" };
	const rename = { "Explorative & Other Toys": "Miscellaneous Toys" };

	// @HUMAN: [Copy] caption + description are hardcoded; move to copy.json if they need editing.
	const caption = "What kids ask Santa for, by age";
	// Total kids across every age column (one letter = one kid).
	// @HUMAN: [Data] Assumes no kid wrote more than one letter; swap in a deduped count if that's not true.
	const totalKids = sum(lettersByAgeRaw, (d) => +d.letters);
	const description = `Share of letters at each age that asked for at least one item in each category, from ${format(",")(totalKids)} kids ages 6–18. A letter can ask for several, so columns add up to more than 100%.`;

	// Applies the exclude / merge / rename lists above, then tags each row with the label it
	// will display under. Merged categories end up sharing a label so they can be summed below.
	const data = rawData
		.filter((d) => !exclude.includes(d.category_label))
		.map((d) => {
			const mergedLabel = merge[d.category_label] ?? d.category_label;
			return {
				age: +d.age,
				label: rename[mergedLabel] ?? mergedLabel,
				letters: +d.letters
			};
		});

	// Total letters written at each age, used as the denominator.
	const totalLettersByAge = new Map(
		lettersByAgeRaw.map((d) => [+d.age, +d.letters])
	);

	// Columns: every age in the data, ascending.
	// @HUMAN: [Data] The 18 column is 18-year-olds only, not 18+. (Its item count per letter
	// only makes sense with the age-18 total, not with all letters from 18 and up.)
	const ages = [...new Set(data.map((d) => d.age))].sort((a, b) => a - b);
	const columns = ages.map((age) => ({ key: age, label: `${age}` }));

	// Letters per age + display label. Merged categories are summed here.
	// @HUMAN: [Data] Summing slightly overcounts merged rows: a letter asking for both
	// Youth Electronics and Tech & Devices is counted twice. Exact numbers need a recount
	// from the raw letters.
	const lettersByAgeAndLabel = rollup(
		data,
		(rows) => sum(rows, (d) => d.letters),
		(d) => d.age,
		(d) => d.label
	);

	// Rows: categories ordered by total letters asking for them (most requested on top).
	const totalLettersByLabel = rollup(
		data,
		(rows) => sum(rows, (d) => d.letters),
		(d) => d.label
	);
	const labels = [...totalLettersByLabel.keys()].sort(
		(a, b) => totalLettersByLabel.get(b) - totalLettersByLabel.get(a)
	);

	// Percent = letters at that age asking for the category / all letters at that age.
	// Missing age/category combos (a few at 16–18) count as 0%.
	const rows = labels.map((label) => ({
		label,
		values: ages.map(
			(age) =>
				((lettersByAgeAndLabel.get(age)?.get(label) ?? 0) /
					totalLettersByAge.get(age)) *
				100
		)
	}));
</script>

<HeatmapTable {caption} {description} columnName="Age" {columns} {rows} />
