import letterMetaRaw from "$data/letters.csv";
import letterCropsRaw from "$data/faves.csv";
import getJpegSize from "$utils/getJpegSize.js";

const IMAGE_DIR = "static/assets/faves-images";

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
			text: d.text || "",
			...cropsById.get(d.id),
			...getImageSizes(d.id)
		}));
}

// Pixel sizes of the blurred letter + its crop, read from the files at build time.
// The page uses these to reserve space before images load (no layout jumps, and
// arrangeCrops can lay out crops without waiting for every image).
function getImageSizes(id) {
	const blurred = getJpegSize(`${IMAGE_DIR}/blurred/${id}.jpg`);
	const cropped = getJpegSize(`${IMAGE_DIR}/cropped/${id}.jpg`);
	return {
		letterW: blurred?.width ?? 1,
		letterH: blurred?.height ?? 1,
		cropW: cropped?.width ?? 0,
		cropH: cropped?.height ?? 0
	};
}

export async function load() {
	return {
		letterData: getLetterData()
	};
}
