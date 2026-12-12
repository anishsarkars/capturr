import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

const DMG_PATH = path.resolve(
	process.cwd(),
	"../desktop-gpui/target/aarch64-apple-darwin/release/bundle/dmg/Captur_0.7.0_aarch64.dmg",
);

const FALLBACK_DMG_URL =
	process.env.NEXT_PUBLIC_DMG_URL ||
	"https://github.com/anishsarkars/Captur/releases/latest/download/Captur_0.7.0_aarch64.dmg";

export async function GET() {
	try {
		const info = await stat(DMG_PATH);
		const stream = createReadStream(DMG_PATH);
		const webStream = Readable.toWeb(stream) as ReadableStream<Uint8Array>;

		return new Response(webStream, {
			status: 200,
			headers: {
				"Content-Type": "application/x-apple-diskimage",
				"Content-Disposition": 'attachment; filename="Captur_0.7.0_aarch64.dmg"',
				"Content-Length": String(info.size),
				"Cache-Control": "no-store",
			},
		});
	} catch {
		return Response.redirect(FALLBACK_DMG_URL, 302);
	}
}
