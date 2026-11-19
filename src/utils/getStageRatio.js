/**
 * How tall a section's letter stage must be, as a fraction of the stage width,
 * so its lowest letter isn't clipped.
 *
 * Every vertical number in a letter's box scales with the stage width:
 *   top    = y% (margin-top % resolves against width)
 *   width  = s% × letterScale
 *   height = width × letterH / letterW (aspect-ratio)
 * Letters rotate around their center, so the rotated bounding box grows
 * equally up and down: bottom = top + h/2 + rotatedH/2.
 *
 * @param {Array} letters rows from letterData (y, r, s, letterW, letterH)
 * @param {number} letterScale same factor the CSS applies to --s
 * @returns {number} e.g. 2.3 means "stage is 230% as tall as it is wide"
 */
export default function getStageRatio(letters = [], letterScale = 1) {
	let lowestBottom = 0;

	for (const { y, r, s, letterW, letterH } of letters) {
		const width = s * letterScale;
		const height = (width * letterH) / letterW;
		const radians = (r * Math.PI) / 180;
		const rotatedHeight =
			width * Math.abs(Math.sin(radians)) + height * Math.abs(Math.cos(radians));
		const bottom = y + height / 2 + rotatedHeight / 2;
		lowestBottom = Math.max(lowestBottom, bottom);
	}

	return lowestBottom / 100;
}
