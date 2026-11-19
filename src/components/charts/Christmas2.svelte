<script>
	import { hierarchy, partition, format } from "d3";
	import rawData from "$data/christmas-spellings.csv";

	const CORRECT = "christmas";
	const HEIGHT = 6000;
	const FILL = 0.7; // share of vertical space that is ink (rest is gaps between branches)
	const BAR = 2; // node bar width
	const MIN_FONT = 9;
	const BASE_WEIGHT = 2; // weight every spelling gets before log2(count) is added
	const MIN_BAND = 14; // px of vertical room guaranteed to the smallest spelling
	const margin = { top: 8, right: 8, bottom: 8, left: 8 };

	const words = rawData.map((d) => ({ name: d.id, count: +d.letters }));

	// prefix tree: each node is a prefix, `end` = letters that stopped exactly here
	function buildTree(list) {
		const root = { prefix: "", char: "", end: 0, children: [] };
		for (const { name, count } of list) {
			let node = root;
			for (let i = 0; i < name.length; i++) {
				const prefix = name.slice(0, i + 1);
				let child = node.children.find((c) => c.prefix === prefix);
				if (!child) {
					child = { prefix, char: name[i], end: 0, children: [] };
					node.children.push(child);
				}
				node = child;
			}
			node.end += count;
		}
		return root;
	}

	// real letter counts, kept for labels
	const root = hierarchy(buildTree(words)).sum((d) => d.end);
	root.each((n) => (n.count = n.value));

	// layout weight: each spelling gets BASE_WEIGHT + log2(count), so one-offs stay
	// visible while branches still sum exactly (ribbons stay conserved at every split)
	root
		.sum((d) => (d.end ? BASE_WEIGHT + Math.log2(d.end) : 0))
		.sort((a, b) => b.count - a.count);

	// grow past HEIGHT if needed so a count-1 spelling always gets MIN_BAND px
	const innerH = Math.max(
		HEIGHT - margin.top - margin.bottom,
		(MIN_BAND * root.value) / BASE_WEIGHT
	);
	const svgH = innerH + margin.top + margin.bottom;

	// vertical layout is width-independent, so compute it once
	partition().size([innerH, 1])(root);

	root.each((n) => {
		n.h = (n.value / root.value) * innerH * FILL;
		n.top = n.x0 + (n.x1 - n.x0 - n.h) / 2;
		n.correct = n.depth > 0 && CORRECT.startsWith(n.data.prefix);
	});

	// stack each node's outgoing ribbons from the top of its bar;
	// leftover at the bottom = letters that ended at this prefix
	root.each((n) => {
		let offset = 0;
		for (const c of n.children ?? []) {
			c.sy = n.top + offset;
			offset += c.h;
		}
	});

	const links = root.descendants().slice(1);
	const nodes = root.descendants();
	const fmt = format(",");

	let width = $state(0);
	let hovered = $state(null);

	const innerW = $derived(Math.max(0, width - margin.left - margin.right));
	const colW = $derived(innerW / root.height);
	const maxFont = $derived(Math.min(36, colW * 0.8));

	const active = $derived(
		hovered ? new Set([...hovered.ancestors(), ...hovered.descendants()]) : null
	);

	function ribbon(c) {
		const x0 = (c.depth - 1) * colW + BAR;
		const x1 = c.depth * colW;
		const xm = (x0 + x1) / 2;
		const { sy, top: ty, h } = c;
		return `M${x0},${sy}C${xm},${sy} ${xm},${ty} ${x1},${ty}L${x1},${ty + h}C${xm},${ty + h} ${xm},${sy + h} ${x0},${sy + h}Z`;
	}

	function fontSize(c) {
		return Math.min(maxFont, (c.x1 - c.x0) * 0.85);
	}

	const info = $derived.by(() => {
		if (!hovered) return "Hover a path to trace a spelling";
		const { prefix, end } = hovered.data;
		const label = prefix.replace(/ /g, "␣");
		if (!hovered.children)
			return `“${label}” — ${fmt(end)} letter${end === 1 ? "" : "s"}`;
		const stopped = end ? ` (${fmt(end)} stop at “${label}”)` : "";
		return `${fmt(hovered.count)} letters start with “${label}…”${stopped}`;
	});
</script>

<figure>
	<figcaption>
		{words.length} ways to misspell “Christmas”
	</figcaption>
	<p class="info" aria-live="polite">{info}</p>
	<div class="chart" bind:clientWidth={width}>
		{#if width}
			<svg
				{width}
				height={svgH}
				role="img"
				aria-label="Sankey diagram of {words.length} misspellings of Christmas, branching letter by letter"
				onpointerleave={() => (hovered = null)}
			>
				<g transform="translate({margin.left},{margin.top})">
					<g class="links">
						{#each links as c (c.data.prefix)}
							<path
								role="presentation"
								d={ribbon(c)}
								class:is-correct={c.correct}
								class:is-active={active?.has(c)}
								class:is-dim={active && !active.has(c)}
								onpointerenter={() => (hovered = c)}
							/>
						{/each}
					</g>

					<g class="nodes">
						{#each nodes as n (n.data.prefix)}
							<rect
								x={n.depth * colW}
								y={n.top}
								width={BAR}
								height={Math.max(n.h, 0.5)}
								class:is-correct={n.correct}
								class:is-dim={active && !active.has(n)}
							/>
						{/each}
					</g>

					<g class="letters">
						{#each links as c (c.data.prefix)}
							{@const fs = fontSize(c)}
							{#if fs >= MIN_FONT || active?.has(c)}
								{@const x = (c.depth - 0.5) * colW + BAR / 2}
								{@const y = (c.sy + c.top) / 2 + c.h / 2}
								{@const size = Math.max(fs, active?.has(c) ? 12 : 0)}
								<text
									{x}
									{y}
									style="font-size: {size}px"
									class:is-correct={c.correct}
									class:is-dim={active && !active.has(c)}
								>
									{c.data.char === " " ? "␣" : c.data.char}
								</text>
							{/if}
						{/each}
					</g>
				</g>
			</svg>
		{/if}
	</div>
</figure>

<style>
	figcaption {
		font-family: var(--font-sans);
		font-weight: bold;
	}

	.info {
		font-family: var(--font-sans);
		font-size: 14px;
		color: var(--color-fg-light);
		min-height: 1.5em;
		margin: 0.25rem 0;
	}

	.chart {
		width: 100%;
	}

	svg {
		display: block;
		overflow: visible;
	}

	path {
		fill: var(--color-red);
		opacity: 0.65;
		transition: opacity 150ms;
	}

	path.is-correct {
		fill: var(--color-green);
		opacity: 0.75;
	}

	path.is-active {
		opacity: 1;
		stroke: var(--color-gray-900);
		stroke-width: 0.75px;
	}

	rect {
		fill: var(--color-red);
	}

	rect.is-correct {
		fill: var(--color-green);
	}

	.is-dim {
		opacity: 0.15;
	}

	text {
		font-family: var(--font-mono);
		font-weight: bold;
		text-anchor: middle;
		dominant-baseline: middle;
		fill: var(--color-gray-900);
		stroke: var(--color-white);
		stroke-width: 3px;
		paint-order: stroke;
		pointer-events: none;
	}
</style>
