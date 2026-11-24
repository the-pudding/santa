<script>
	import { rollup, sum, format } from "d3";
	import HeatmapTable from "$components/charts/HeatmapTable.svelte";
	import rawData from "$data/items-by-age.csv";
	import lettersByAgeRaw from "$data/items-letters-by-age.csv";

	// groupByToy: split rows into "Toys" / "Not toys" sections instead of one ranked list
	const { groupByToy = false } = $props();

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
		"Action Figures & Accessories": "Action Figures"
	};

	// Years per age column. 1 = every age gets its own column; 2, 3, 4… groups ages into
	// bins starting from the youngest age. Leftover ages that don't fill a whole bin get
	// folded into the last full one (e.g. 3 → 6–8, 9–11, 12–14, 15–18).
	const ageBinSize = 2;

	// @HUMAN: [Copy] caption + description are hardcoded; move to copy.json if they need editing.
	const caption = "What kids ask Santa for, by age";
	// Total kids across every age column (one letter = one kid).
	// @HUMAN: [Data] Assumes no kid wrote more than one letter; swap in a deduped count if that's not true.
	const totalKids = sum(lettersByAgeRaw, (d) => +d.letters);
	const description = `Percent of letters that asked for each category, from ${format(",")(totalKids)} kids ages 6–18.`;

	// Maps an age to the first age of its bin, counting up from the youngest age in the data.
	// Bin index is capped at the last full bin so straggler ages join it instead of
	// making a tiny column of their own.
	const youngestAge = Math.min(...rawData.map((d) => +d.age));
	const oldestAge = Math.max(...rawData.map((d) => +d.age));
	const fullBinCount = Math.floor((oldestAge - youngestAge + 1) / ageBinSize);
	const lastBinIndex = Math.max(fullBinCount - 1, 0);
	const toAgeBin = (age) => {
		const binIndex = Math.min(
			Math.floor((age - youngestAge) / ageBinSize),
			lastBinIndex
		);
		return youngestAge + binIndex * ageBinSize;
	};

	// toy / non_toy for each category. Merged rows take the group of the category they merge
	// INTO (so Youth Electronics, a toy, lands with Tech & Devices under non-toys).
	const groupByCategory = new Map(
		rawData.map((d) => [d.category_label, d.category_group])
	);

	// Applies the exclude / merge / rename lists above, then tags each row with the label it
	// will display under. Merged categories end up sharing a label so they can be summed below.
	const data = rawData
		.filter((d) => !exclude.includes(d.category_label))
		.map((d) => {
			const mergedLabel = merge[d.category_label] ?? d.category_label;
			return {
				age: +d.age,
				ageBin: toAgeBin(+d.age),
				label: rename[mergedLabel] ?? mergedLabel,
				group: groupByCategory.get(mergedLabel),
				letters: +d.letters
			};
		});

	// Total letters written in each age bin, used as the denominator.
	// (Each letter has one age, so summing across ages in a bin doesn't double count.)
	const totalLettersByAgeBin = rollup(
		lettersByAgeRaw,
		(rows) => sum(rows, (d) => +d.letters),
		(d) => toAgeBin(+d.age)
	);

	// Columns: one per age bin, ascending, labeled "6" or "6–8" (using the oldest age
	// actually in that bin, so the last bin shows any stragglers, e.g. "15–18").
	// @HUMAN: [Data] The 18 column is 18-year-olds only, not 18+. (Its item count per letter
	// only makes sense with the age-18 total, not with all letters from 18 and up.)
	const oldestAgeByBin = rollup(
		data,
		(rows) => Math.max(...rows.map((d) => d.age)),
		(d) => d.ageBin
	);
	const ageBins = [...oldestAgeByBin.keys()].sort((a, b) => a - b);
	const columns = ageBins.map((binStart) => {
		const binEnd = oldestAgeByBin.get(binStart);
		return {
			key: binStart,
			label: binEnd === binStart ? `${binStart}` : `${binStart}–${binEnd}`
		};
	});

	// Letters per age bin + display label. Merged categories are summed here.
	// @HUMAN: [Data] Summing slightly overcounts merged rows: a letter asking for both
	// Youth Electronics and Tech & Devices is counted twice. Exact numbers need a recount
	// from the raw letters.
	const lettersByAgeBinAndLabel = rollup(
		data,
		(rows) => sum(rows, (d) => d.letters),
		(d) => d.ageBin,
		(d) => d.label
	);

	// One display label → its toy / non_toy group (after merges).
	const groupByLabel = new Map(data.map((d) => [d.label, d.group]));

	// Rows: categories ordered by total letters asking for them (most requested on top).
	const totalLettersByLabel = rollup(
		data,
		(rows) => sum(rows, (d) => d.letters),
		(d) => d.label
	);
	const labels = [...totalLettersByLabel.keys()].sort(
		(a, b) => totalLettersByLabel.get(b) - totalLettersByLabel.get(a)
	);

	// Percent = letters in that age bin asking for the category / all letters in that age bin.
	// Missing age/category combos (a few at 16–18) count as 0%.
	const rows = labels.map((label) => ({
		label,
		group: groupByLabel.get(label),
		values: ageBins.map(
			(ageBin) =>
				((lettersByAgeBinAndLabel.get(ageBin)?.get(label) ?? 0) /
					totalLettersByAgeBin.get(ageBin)) *
				100
		)
	}));

	// When grouped: two sections in one figure, toys then everything else. Rows keep their
	// overall rank order. When not grouped: one untitled section with every row.
	// @HUMAN: [Copy] section titles are hardcoded.
	const groups = $derived(
		groupByToy
			? [
					{ title: "Toys", rows: rows.filter((row) => row.group === "toy") },
					{
						title: "Not toys",
						rows: rows.filter((row) => row.group === "non_toy")
					}
				]
			: [{ title: "", rows }]
	);
</script>

<HeatmapTable {caption} {description} columnName="Age" {columns} {groups} />
