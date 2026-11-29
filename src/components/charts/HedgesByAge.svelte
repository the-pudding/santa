<script>
	import { rollups, sum, format } from "d3";
	import BarChart from "$components/charts/BarChart.svelte";
	import rawData from "$data/hedge-share-by-age.csv";

	// Years per bar. 1 = every age gets its own bar; 2, 3, 4… groups ages into bins starting
	// from the youngest age. Leftover ages that don't fill a whole bin get folded into the
	// last full one (e.g. 2 → 6–7, 8–9 … 16–18). Same binning as the age heatmaps.
	const ageBinSize = 2;

	const data = rawData.map((d) => ({
		age: +d.age,
		letters: +d.letters,
		lettersWithHedge: +d.letters_with_hedge
	}));

	// Maps an age to the first age of its bin, counting up from the youngest age in the data.
	// Bin index is capped at the last full bin so straggler ages join it instead of
	// making a tiny bar of their own.
	const youngestAge = Math.min(...data.map((d) => d.age));
	const oldestAge = Math.max(...data.map((d) => d.age));
	const fullBinCount = Math.floor((oldestAge - youngestAge + 1) / ageBinSize);
	const lastBinIndex = Math.max(fullBinCount - 1, 0);
	const toAgeBin = (age) => {
		const binIndex = Math.min(
			Math.floor((age - youngestAge) / ageBinSize),
			lastBinIndex
		);
		return youngestAge + binIndex * ageBinSize;
	};

	// One bar per age bin: letters with at least one hedge / all letters in that bin.
	// Summing counts before dividing weights each age by its letter count (so the small
	// age-18 group doesn't drag its bin around).
	const bars = rollups(
		data,
		(rows) => {
			const binEnd = Math.max(...rows.map((d) => d.age));
			const binStart = toAgeBin(rows[0].age);
			return {
				label: binEnd === binStart ? `${binStart}` : `${binStart}–${binEnd}`,
				value:
					(sum(rows, (d) => d.lettersWithHedge) / sum(rows, (d) => d.letters)) *
					100
			};
		},
		(d) => toAgeBin(d.age)
	)
		.sort(([binA], [binB]) => binA - binB)
		.map(([, bar]) => bar);

	const totalKids = sum(data, (d) => d.letters);

	// @HUMAN: [Copy] caption + description are hardcoded; move to copy.json if they need editing.
	const caption = "Older kids hedge more";
	const description = `Share of letters with at least one hedge, from ${format(",")(totalKids)} kids ages 6–18.`;
</script>

<BarChart
	{caption}
	{description}
	{bars}
	ariaLabel="Percent of letters with a hedge, by writer's age"
	labelPrefix="Ages"
	unit="of letters"
	formatValue={(d) => `${Math.round(d)}%`}
	showAllValues
/>
