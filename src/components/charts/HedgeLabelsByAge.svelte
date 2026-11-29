<script>
	import { rollup, sum, format } from "d3";
	import HeatmapTable from "$components/charts/HeatmapTable.svelte";
	import rawData from "$data/hedge-label-by-age.csv";

	// Display names for each hedge label in the CSV.
	// @HUMAN: [Copy] first-pass names; edit freely (or move to copy.json).
	const labelNames = {
		blanket_gratitude: "Thankful for anything",
		conditional: "If you can",
		flexibility_choice: "Your choice",
		minimizing_volume: "Just a few things",
		politeness_apology: "Sorry / please",
		tentative_fallback: "Or something else",
		permission_decline: "It's OK if not",
		merit_altruism_hardship: "Deserving or in need",
		price_quality: "Doesn't have to be fancy"
	};

	// Years per age column. 1 = every age gets its own column; 2, 3, 4… groups ages into
	// bins starting from the youngest age. Leftover ages that don't fill a whole bin get
	// folded into the last full one (e.g. 3 → 6–8, 9–11, 12–14, 15–18).
	const ageBinSize = 2;

	// The CSV repeats each age's total letter count on every label row, so take it once per age.
	const lettersByAge = new Map(rawData.map((d) => [+d.age, +d.letters]));

	// @HUMAN: [Copy] caption + description are hardcoded; move to copy.json if they need editing.
	const caption = "How kids hedge their asks, by age";
	const totalKids = sum(lettersByAge.values());
	const description = `Share of letters that used each kind of hedge, from ${format(",")(totalKids)} kids ages 6–18.`;

	// Maps an age to the first age of its bin, counting up from the youngest age in the data.
	// Bin index is capped at the last full bin so straggler ages join it instead of
	// making a tiny column of their own.
	const ages = [...lettersByAge.keys()];
	const youngestAge = Math.min(...ages);
	const oldestAge = Math.max(...ages);
	const fullBinCount = Math.floor((oldestAge - youngestAge + 1) / ageBinSize);
	const lastBinIndex = Math.max(fullBinCount - 1, 0);
	const toAgeBin = (age) => {
		const binIndex = Math.min(
			Math.floor((age - youngestAge) / ageBinSize),
			lastBinIndex
		);
		return youngestAge + binIndex * ageBinSize;
	};

	const data = rawData.map((d) => ({
		age: +d.age,
		ageBin: toAgeBin(+d.age),
		label: labelNames[d.label] ?? d.label,
		mentions: +d.mentions
	}));

	// Total letters written in each age bin, used as the denominator.
	const totalLettersByAgeBin = rollup(
		ages,
		(agesInBin) => sum(agesInBin, (age) => lettersByAge.get(age)),
		(age) => toAgeBin(age)
	);

	// Columns: one per age bin, ascending, labeled "6" or "6–7" (using the oldest age
	// actually in that bin, so the last bin shows any stragglers, e.g. "16–18").
	const oldestAgeByBin = rollup(
		ages,
		(agesInBin) => Math.max(...agesInBin),
		(age) => toAgeBin(age)
	);
	const ageBins = [...oldestAgeByBin.keys()].sort((a, b) => a - b);
	const columns = ageBins.map((binStart) => {
		const binEnd = oldestAgeByBin.get(binStart);
		return {
			key: binStart,
			label: binEnd === binStart ? `${binStart}` : `${binStart}–${binEnd}`
		};
	});

	// Letters using each hedge, per age bin.
	// @HUMAN: [Data] Assumes `mentions` counts letters (each letter once per hedge type), not
	// every individual hedge phrase. If a letter can count twice for one type, these overstate.
	const mentionsByAgeBinAndLabel = rollup(
		data,
		(rows) => sum(rows, (d) => d.mentions),
		(d) => d.ageBin,
		(d) => d.label
	);

	// Rows: hedge types ordered by total mentions (most common on top).
	const totalMentionsByLabel = rollup(
		data,
		(rows) => sum(rows, (d) => d.mentions),
		(d) => d.label
	);
	const labels = [...totalMentionsByLabel.keys()].sort(
		(a, b) => totalMentionsByLabel.get(b) - totalMentionsByLabel.get(a)
	);

	// Percent = letters in that age bin using the hedge / all letters in that age bin.
	const rows = labels.map((label) => ({
		label,
		values: ageBins.map(
			(ageBin) =>
				((mentionsByAgeBinAndLabel.get(ageBin)?.get(label) ?? 0) /
					totalLettersByAgeBin.get(ageBin)) *
				100
		)
	}));
</script>

<HeatmapTable {caption} {description} columnName="Age" {columns} {rows} />
