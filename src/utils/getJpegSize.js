import { existsSync, readFileSync } from "node:fs";

/**
 * Reads a JPEG's pixel width/height from its header (server/build-time only).
 * Knowing image sizes up front lets the page reserve space before images load,
 * so we can lazy-load without layout jumps.
 *
 * Walks the JPEG markers until it hits a "start of frame" (SOF) marker, which
 * stores height then width as 16-bit numbers.
 *
 * @HUMAN: [Perf] JPEG only. If you switch to webp/avif, swap this for the
 * `image-size` npm package (same idea, more formats).
 */
export default function getJpegSize(path) {
	// not every letter has every image variant (e.g. "regular" letters have no crop)
	if (!existsSync(path)) return null;
	const bytes = readFileSync(path);
	let offset = 2; // skip the FFD8 "start of image" marker

	while (offset < bytes.length) {
		if (bytes[offset] !== 0xff) return null;
		const marker = bytes[offset + 1];
		const length = bytes.readUInt16BE(offset + 2);

		// SOF0–SOF15, except DHT (C4), JPG (C8) and DAC (CC)
		const isStartOfFrame =
			marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);

		if (isStartOfFrame) {
			return {
				height: bytes.readUInt16BE(offset + 5),
				width: bytes.readUInt16BE(offset + 7)
			};
		}
		offset += 2 + length;
	}
	return null;
}
