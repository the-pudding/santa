import resize from "./resize.js";

/**
 * Lay out absolutely-positioned "crop" elements inside a container so that
 * 1) none are clipped by the container's edges, and
 * 2) none overlap each other.
 *
 * usage:
 * <div class="view" use:arrangeCrops={{ selector: ".cropped" }}>
 *
 * Each target element can declare (as data attributes):
 *   data-r   rotation (deg) of its transformed ancestor, so screen-space
 *            offsets can be converted to local space. default 0
 *   data-nx  nudge x direction/strength (+ = right, - = left)
 *   data-ny  nudge y direction/strength (+ = down,  - = up)
 *
 * The nudge is applied as the starting offset (nx * own width * params.nudge,
 * same for y) AND sets which direction the element prefers to move when
 * resolving overlaps.
 *
 * Writes the result to CSS vars --dx / --dy on the element's PARENT (so
 * siblings like a leader line can read them too), in px, in the local
 * space of the element. Its CSS must include e.g.
 *   transform: translate(-50%, -50%) translate(var(--dx, 0px), var(--dy, 0px));
 *
 * params { selector, padding, gap, step, maxSteps, nudge, debounce }
 *   nudge:   starting offset per nudge unit, as a fraction of own size
 *   padding: min rem between an element and the container edge
 *   gap:     min rem between two elements
 *   step:    rem per search step when hunting for a free spot
 *   maxSteps: how far to search (step * maxSteps) before giving up
 */

// @HUMAN: [Design] spacing defaults (rem, so they scale with the user's font size).
// Raise gap for more breathing room between crops; raise nudge for stronger CSV nudges.
const DEFAULTS = {
	selector: ".cropped",
	padding: 0.5,
	gap: 0.5,
	step: 0.5,
	maxSteps: 60,
	nudge: 0.5,
	debounce: 150
};

// converts rem to px using the root font size at layout time
function remToPx(rem) {
	return rem * parseFloat(getComputedStyle(document.documentElement).fontSize);
}

// 8 compass directions + a few in-betweens, unit length
const DIRECTIONS = Array.from({ length: 16 }, (_, i) => {
	const a = (i / 16) * Math.PI * 2;
	return [Math.cos(a), Math.sin(a)];
});

function intersects(a, b, gap) {
	return !(
		a.right + gap <= b.left ||
		a.left >= b.right + gap ||
		a.bottom + gap <= b.top ||
		a.top >= b.bottom + gap
	);
}

function shift(rect, dx, dy) {
	return {
		left: rect.left + dx,
		right: rect.right + dx,
		top: rect.top + dy,
		bottom: rect.bottom + dy
	};
}

// smallest shift that puts rect inside bounds (left/top win if it can't fit)
function clampShift(rect, bounds) {
	let dx = 0;
	let dy = 0;
	if (rect.right > bounds.right) dx = bounds.right - rect.right;
	if (rect.left + dx < bounds.left) dx = bounds.left - rect.left;
	if (rect.bottom > bounds.bottom) dy = bounds.bottom - rect.bottom;
	if (rect.top + dy < bounds.top) dy = bounds.top - rect.top;
	return [dx, dy];
}

// screen-space offset -> local offset inside an ancestor rotated by deg
function toLocal(sx, sy, deg) {
	const t = (deg * Math.PI) / 180;
	const c = Math.cos(t);
	const s = Math.sin(t);
	return [sx * c + sy * s, -sx * s + sy * c];
}

function place(items, bounds, { gap, step, maxSteps, nudge }) {
	const placed = [];

	for (const item of items) {
		const { rect, nx, ny } = item;
		const w = rect.right - rect.left;
		const h = rect.bottom - rect.top;

		// start: nudge, then pull back on screen
		const sx = nx * w * nudge;
		const sy = ny * h * nudge;
		const [cx, cy] = clampShift(shift(rect, sx, sy), bounds);
		const start = [sx + cx, sy + cy];

		// search order: toward the nudge first; with no nudge, vertical first
		// (the column is tall and narrow, so sideways moves clip quickly)
		const score =
			nx || ny ? (d) => d[0] * nx + d[1] * ny : (d) => Math.abs(d[1]);
		const dirs = [...DIRECTIONS].sort((a, b) => score(b) - score(a));

		let best = null;
		search: for (let k = 0; k <= maxSteps; k++) {
			for (const [ux, uy] of k === 0 ? [[0, 0]] : dirs) {
				let ox = start[0] + ux * k * step;
				let oy = start[1] + uy * k * step;
				const [kx, ky] = clampShift(shift(rect, ox, oy), bounds);
				ox += kx;
				oy += ky;
				const r = shift(rect, ox, oy);
				if (!placed.some((p) => intersects(r, p, gap))) {
					best = [ox, oy, r];
					break search;
				}
			}
		}

		// no free spot within range: stay on screen, accept the overlap
		if (!best) best = [...start, shift(rect, ...start)];

		item.offset = [best[0], best[1]];
		placed.push(best[2]);
	}
}

export default function arrangeCrops(node, params = {}) {
	let opts = { ...DEFAULTS, ...params };
	let frame;

	function run() {
		const els = [...node.querySelectorAll(opts.selector)];
		if (!els.length) return;

		// 1) reset offsets, then read every rect in one pass (single layout)
		els.forEach((el) => {
			el.parentElement.style.setProperty("--dx", "0px");
			el.parentElement.style.setProperty("--dy", "0px");
		});

		const padding = remToPx(opts.padding);
		const box = node.getBoundingClientRect();
		const bounds = {
			left: box.left + padding,
			right: box.right - padding,
			top: box.top + padding,
			bottom: box.bottom - padding
		};

		const items = els
			.map((el) => ({
				el,
				rect: el.getBoundingClientRect(),
				r: +el.dataset.r || 0,
				nx: +el.dataset.nx || 0,
				ny: +el.dataset.ny || 0
			}))
			// skip images that haven't loaded yet (zero size)
			.filter((d) => d.rect.width && d.rect.height)
			// top-to-bottom so earlier crops keep their spot
			.sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left);

		// 2) solve in screen space
		place(items, bounds, {
			...opts,
			gap: remToPx(opts.gap),
			step: remToPx(opts.step)
		});

		// 3) write all offsets (converted to each element's local space)
		items.forEach(({ el, offset, r }) => {
			const [dx, dy] = toLocal(offset[0], offset[1], r);
			el.parentElement.style.setProperty("--dx", `${dx.toFixed(1)}px`);
			el.parentElement.style.setProperty("--dy", `${dy.toFixed(1)}px`);
		});
	}

	function schedule() {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(run);
	}

	// images change size as they load; load doesn't bubble, so capture it
	node.addEventListener("load", schedule, true);
	node.addEventListener("resize", schedule);
	const observer = resize(node, { debounce: opts.debounce });

	// init (resize.js skips its first observation)
	schedule();
	// caption heights change once web fonts swap in
	document.fonts?.ready.then(schedule);

	return {
		// any param change re-runs layout (e.g. pass a captions flag so toggling
		// captions — which changes crop heights — re-arranges)
		update(params) {
			opts = { ...DEFAULTS, ...params };
			schedule();
		},
		destroy() {
			cancelAnimationFrame(frame);
			node.removeEventListener("load", schedule, true);
			node.removeEventListener("resize", schedule);
			observer.destroy();
		}
	};
}
