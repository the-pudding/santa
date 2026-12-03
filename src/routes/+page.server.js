import dearSantaRaw from "$data/dear-santa.csv";
import spellingRaw from "$data/spelling.csv";
import percentRaw from "$data/percent.csv";
import othersRaw from "$data/others.csv";
import beliefRaw from "$data/belief.csv";
import christmasSpellingRaw from "$data/christmas-spellings.csv";
import christmasTreeRaw from "$data/christmas-tree.csv";
import letterMetaRaw from "$data/letters.csv";
import letterCropsRaw from "$data/faves.csv";
import getJpegSize from "$utils/getJpegSize.js";
import { shuffler, randomLcg, sort, descending, ascending } from "d3";

// Shuffles the Dear Santa rows with a seeded random generator, so the order
// looks random but is identical on every build. Change the seed for a new order.
// @HUMAN: [Design] Try other seeds if you want a different opening sequence.
const SHUFFLE_SEED = 0.42;

const IMAGE_DIR = "static/assets/images/faves";

// Joins each letter's hand-set layout (letters.csv: position, rotation, scale,
// nudge) with its crop metadata (faves.csv: crop box as % of the letter image).
// Runs at build time so components get chart-ready numbers.
function getLetterData() {
	const cropsById = new Map(
		letterCropsRaw.map((d) => [
			d.id,
			{
				// crop box, % of the letter image (top-left corner + size)
				cx: +d.x,
				cy: +d.y,
				cw: +d.w,
				ch: +d.h,
				age: d.age ? +d.age : null
			}
		])
	);

	return letterMetaRaw
		.filter((d) => d.hide !== "TRUE")
		.map((d) => ({
			id: d.id,
			section: d.section,
			x: d.x ? +d.x : 50,
			y: d.y ? +d.y : 0,
			r: d.r ? +d.r : 0,
			s: d.s ? +d.s : 100,
			nx: d.nudge_x ? +d.nudge_x : 0,
			ny: d.nudge_y ? +d.nudge_y : 0,
			crop: d.crop === "TRUE",
			regular: d.regular === "TRUE",
			text: d.text || "",
			...cropsById.get(d.id),
			...getImageSizes(d.id, d.regular === "TRUE")
		}));
}

// Pixel sizes of the blurred letter + its crop, read from the files at build time.
// The page uses these to reserve space before images load (no layout jumps, and
// arrangeCrops can lay out crops without waiting for every image).
function getImageSizes(id, hasRegular) {
	const blurred = getJpegSize(`${IMAGE_DIR}/blurred/${id}.jpg`);
	const cropped = getJpegSize(`${IMAGE_DIR}/cropped/${id}.jpg`);
	// unblurred full letter, only present for rows flagged "regular" in letters.csv
	const regular = hasRegular
		? getJpegSize(`${IMAGE_DIR}/regular/${id}.jpg`)
		: null;
	return {
		letterW: blurred?.width ?? 1,
		letterH: blurred?.height ?? 1,
		cropW: cropped?.width ?? 0,
		cropH: cropped?.height ?? 0,
		regularW: regular?.width ?? 0,
		regularH: regular?.height ?? 0
	};
}

// Attaches to each letter's misspelling the number of letters that used that same
// spelling (christmas-spellings.csv), then sorts most-common first.
// Some letters list alternates ("chrismis|chrismes"); those take the most common one.
// @HUMAN: [Data] alternates use the MAX count of their spellings; switch to sum if preferred.
function getSpellingData() {
	const countBySpelling = new Map(
		christmasSpellingRaw.map((d) => [d.id.trim().toLowerCase(), +d.letters])
	);

	const spellingWithCounts = spellingRaw.map((d) => {
		const spellings = d.spelling.split("|").map((s) => s.trim().toLowerCase());
		const counts = spellings.map((s) => countBySpelling.get(s) ?? 0);
		return { ...d, count: Math.max(...counts) };
	});

	// most common first; ties broken alphabetically
	return sort(
		spellingWithCounts,
		(a, b) => descending(a.count, b.count) || ascending(a.spelling, b.spelling)
	);
}

// Prepares one photo wall (Wall.svelte): seeded shuffle (optional), each clipping's
// pixel size so the browser can reserve its space before the lazy image loads
// (otherwise the CSS columns re-balance and the wall jumps as you scroll), and
// seeded random jitter (0–1) that Wall.svelte scales into rotation / offset / size.
// Doing the randomness here means server and browser agree, so nothing jumps on hydration.
function getWallData(rows, folder, { shuffle = true } = {}) {
	const random = randomLcg(SHUFFLE_SEED);
	const ordered = shuffle ? shuffler(random)([...rows]) : rows;
	return ordered.map((d) => {
		const size = getJpegSize(`static/assets/images/${folder}/${d.id}.jpg`);
		return {
			...d,
			w: size?.width ?? null,
			h: size?.height ?? null,
			jitterX: random(),
			jitterY: random(),
			jitterRotate: random(),
			jitterScale: random()
		};
	});
}

export async function load() {
	return {
		letterData: getLetterData(),
		dearSantaData: getWallData(dearSantaRaw, "dear-santa"),
		// already sorted most-common first, so keep that order
		spellingData: getWallData(getSpellingData(), "spelling", { shuffle: false }),
		percentData: getWallData(percentRaw, "percent"),
		othersData: getWallData(othersRaw, "others"),
		beliefData: getWallData(beliefRaw, "belief"),
		christmasTreeData: shuffler(randomLcg(SHUFFLE_SEED))([...christmasTreeRaw])
	};
}
