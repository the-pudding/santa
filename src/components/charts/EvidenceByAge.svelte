<script>
	import { rollup, sum, max, scaleSequential, interpolateGreys } from "d3";
	import rawData from "$data/evidence-by-age.csv";

	// @HUMAN: [Copy] caption + reading note are hardcoded; move to copy.json if they need editing.
	const caption = "What kids cite as “Nice List” evidence, by age";
	const readingNote =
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
	const ageLabel = (age) => (age >= threshold ? `${threshold}+` : `${age}`);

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
	// Missing age/category combos (a few at 17 and 18) count as 0%.
	// @HUMAN: [Data] this is share of mentions, not share of letters; switch the denominator
	// to letters-per-age if a letter can cite several categories and that's the better framing.
	const totalByAge = rollup(
		data,
		(rows) => sum(rows, (d) => d.count),
		(d) => d.age
	);
	const countLookup = new Map(
		data.map((d) => [`${d.age}|${d.category}`, d.count])
	);
	const rows = categories.map((category) => ({
		category,
		cells: ages.map((age) => {
			const count = countLookup.get(`${age}|${category}`) ?? 0;
			return { age, percent: (count / totalByAge.get(age)) * 100 };
		})
	}));

	// Grayscale: 0% is near-white, the single largest share is near-black.
	// interpolateGreys tops out short of pure black, which keeps white text readable.
	const maxPercent = max(rows, (row) => max(row.cells, (d) => d.percent));
	const colorScale = scaleSequential(interpolateGreys).domain([0, maxPercent]);

	// Flip label text to white once the cell is dark enough that black text would fail contrast.
	// @HUMAN: [Design] nudge this cutoff if the color scale changes.
	const needsLightText = (percent) => percent / maxPercent > 0.5;
</script>

<figure>
	<figcaption id="evidence-by-age-caption">
		<span class="title">{caption}</span>
		<span class="note">{readingNote}</span>
	</figcaption>

	<!-- a real table: screen readers get row/column headers for every cell for free,
	     and it doubles as the chart's data table alternative.
	     tabindex makes the scroll area keyboard-scrollable on narrow screens. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="scroll"
		tabindex="0"
		role="region"
		aria-labelledby="evidence-by-age-caption"
	>
		<table>
			<thead>
				<tr>
					<th scope="col" class="corner">
						<span class="sr-only">Category</span>
						<span aria-hidden="true">Age →</span>
					</th>
					{#each ages as age}
						<th scope="col" class="age">
							<span class="sr-only">Age</span>
							{ageLabel(age)}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each rows as row}
					<tr>
						<th scope="row" class="category">{categoryLabel(row.category)}</th>
						{#each row.cells as cell}
							{@const rounded = Math.round(cell.percent)}
							<td
								style:background-color={colorScale(cell.percent)}
								class:light-text={needsLightText(cell.percent)}
							>
								{rounded}<span class="sr-only">%</span>
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</figure>

<style>
	figure {
		margin: 0;
		font-size: var(--14px);
	}

	figcaption {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		margin-bottom: 0.75rem;
	}

	.title {
		font-weight: bold;
	}

	.note {
		font-size: var(--12px);
	}

	/* on narrow screens the grid scrolls sideways instead of shrinking cells below a readable size */
	.scroll {
		overflow-x: auto;
	}

	.scroll:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}

	table {
		width: 100%;
		border-collapse: separate;
		/* 1px gap between cells so neighbours with similar shades stay distinguishable */
		border-spacing: 1px;
		font-variant-numeric: tabular-nums;
	}

	th,
	td {
		padding: 0.25rem;
		text-align: center;
		font-weight: normal;
		line-height: 1;
	}

	.age,
	.corner {
		font-size: var(--12px);
	}

	.corner {
		text-align: left;
		white-space: nowrap;
	}

	/* category names stay pinned while the cells scroll on mobile */
	.category {
		position: sticky;
		left: 0;
		text-align: left;
		white-space: nowrap;
		padding-right: 0.5rem;
		/* @HUMAN: [Design] match this to the page background so scrolled cells hide behind it */
		background: var(--color-bg, var(--color-white));
	}

	td {
		/* keeps cells at least ~2 digits wide so labels never collide */
		min-width: 2.5ch;
		height: 2rem;
		color: var(--color-black);
		font-size: var(--12px);
	}

	td.light-text {
		color: var(--color-white);
	}

	@media (min-width: 600px) {
		td {
			font-size: var(--14px);
		}
	}
</style>
