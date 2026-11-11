// Measures a built file: its bytes on disk, and compressed with brotli at maximum quality.
import { brotliCompressSync, constants } from 'node:zlib';

export interface MeasuredFile {
	/** The file, from the build's output folder. */
	readonly path: string;
	/** Bytes on disk. */
	readonly raw: number;
	/** Bytes once compressed with brotli at maximum quality. */
	readonly brotli: number;
}

/** `bytes` compressed with brotli at maximum quality. */
export const brotli = (bytes: Uint8Array): Uint8Array =>
	brotliCompressSync(bytes, {
		params: { [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY },
	});

export function measure(path: string, bytes: Uint8Array): MeasuredFile {
	return { path, raw: bytes.byteLength, brotli: brotli(bytes).byteLength };
}
