<script>
	import { rollup, sum, median, format } from "d3";
	import HeatmapTable from "$components/charts/HeatmapTable.svelte";
	import rawData from "$data/items-by-gender.csv";

	const exclude = [
		"Experiences",
		"Intangible Wishes",
		"Infant/Toddler/Preschool",
		"Other / Unclear",
		"Pets",
		"Other (from Clothing)"
	];
	const merge = { "Youth Electronics": "Tech & Devices" };
	const rename = {
		"Explorative & Other Toys": "Miscellaneous Toys",
		"Action Figures & Accesories": "Action Figures"
	};

	// @HUMAN: [Copy] caption + description are hardcoded; move to copy.json if they need editing.
	const caption = "What kids ask Santa for, by gender";
	// Applies the exclude / merge / rename lists above, then tags each row with the label it
	// will display under. Merged categories end up sharing a label so they can be summed below.
	const data = rawData
		.filter((d) => !exclude.includes(d.category_label))
		.map((d) => {
			const mergedLabel = merge[d.category_label] ?? d.category_label;
			return {
				gender: d.gender,
				label: rename[mergedLabel] ?? mergedLabel,
				letters: +d.letters,
				shareOfLetters: +d.share_of_letters
			};
		});

	// Columns in a fixed order, with display labels.
	// @HUMAN: [Copy] "Unknown" = writer's gender couldn't be determined; rename or drop the column.
	const columns = [
		{ key: "girl", label: "Girl" },
		{ key: "boy", label: "Boy" }
	];

	// Total letters per gender isn't in the CSV, so back it out from each row
	// (letters / share_of_letters). Shares are rounded, so take the median and round.
	// @HUMAN: [Data] Swap in exact totals if the pipeline can export them.
	const totalLettersByGender = rollup(
		rawData,
		(rows) => Math.round(median(rows, (d) => +d.letters / +d.share_of_letters)),
		(d) => d.gender
	);
	const formatCount = format(",");
	const description = `Share of letters that asked for at least one item in each category, from ${formatCount(totalLettersByGender.get("girl"))} girls and ${formatCount(totalLettersByGender.get("boy"))} boys. A letter can ask for several, so columns add up to more than 100%.`;

	// Share of letters per gender + display label. Merged categories are summed here
	// (fine because every share in a gender has the same denominator).
	// @HUMAN: [Data] Summing slightly overcounts merged rows: a letter asking for both
	// Youth Electronics and Tech & Devices is counted twice. Exact numbers need a recount
	// from the raw letters.
	const shareByGenderAndLabel = rollup(
		data,
		(rows) => sum(rows, (d) => d.shareOfLetters),
		(d) => d.gender,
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

	// Percent = letters in that gender asking for the category / all letters in that gender, as 0–100.
	const rows = labels.map((label) => ({
		label,
		values: columns.map(
			(column) => (shareByGenderAndLabel.get(column.key)?.get(label) ?? 0) * 100
		)
	}));
</script>

<HeatmapTable {caption} {description} columnName="Gender" {columns} {rows} />
