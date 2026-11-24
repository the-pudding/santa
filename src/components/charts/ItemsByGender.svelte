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

	// Gap = boy % minus girl %, in percentage points. Shown signed so direction isn't
	// carried by color alone: "−12" leans girl, "+12" leans boy.
	// The sign is explained at the end of the description below.
	const formatGap = (gap) => {
		const rounded = Math.round(gap);
		if (rounded > 0) return `+${rounded}`;
		if (rounded < 0) return `−${Math.abs(rounded)}`;
		return "0";
	};

	// Columns in a fixed order. Girl / Boy are plain numbers; only Gap is colored,
	// on a diverging scale (red = girl-leaning, white = even, green = boy-leaning).
	const columns = [
		{ key: "girl", label: "Girl", color: "none" },
		{ key: "boy", label: "Boy", color: "none" },
		{
			key: "gap",
			label: "Gap",
			color: "diverging",
			format: formatGap,
			unit: " percentage points"
		}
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
	const description = `Percent of letters that asked for each category, from ${formatCount(totalLettersByGender.get("girl"))} girls and ${formatCount(totalLettersByGender.get("boy"))} boys. Gap: + more boys, − more girls.`;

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

	// Percent = letters in that gender asking for the category / all letters in that gender, as 0–100.
	const percentFor = (gender, label) =>
		(shareByGenderAndLabel.get(gender)?.get(label) ?? 0) * 100;

	// One row per category: girl %, boy %, and the gap between them (same order as columns).
	// Sorted by gap ascending, so the most girl-leaning categories sit on top and the most
	// boy-leaning at the bottom.
	const labels = [...new Set(data.map((d) => d.label))];
	const rows = labels
		.map((label) => {
			const girl = percentFor("girl", label);
			const boy = percentFor("boy", label);
			return { label, values: [girl, boy, boy - girl] };
		})
		.sort((a, b) => a.values[2] - b.values[2]);
</script>

<HeatmapTable {caption} {description} columnName="Gender" {columns} {rows} />
