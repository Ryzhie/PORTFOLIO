import { readFile, stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
};

/**
 * Serves images from `vault/attachments/` at `/attachments/<file>`.
 *
 * The vault is the single copy: nothing is duplicated into `public/` at build
 * time, and the existing `outputFileTracingIncludes` already ships `vault/**`
 * with the serverless function. Paths are resolved inside the attachments
 * folder and only image types are returned.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const root = resolve(process.cwd(), "vault", "attachments");
  const target = resolve(root, ...path);
  if (target !== root && !target.startsWith(root + sep)) {
    return new Response("Not found", { status: 404 });
  }
  const dot = target.lastIndexOf(".");
  const type = dot === -1 ? undefined : TYPES[target.slice(dot).toLowerCase()];
  if (!type) return new Response("Not found", { status: 404 });

  try {
    const info = await stat(target);
    if (!info.isFile()) return new Response("Not found", { status: 404 });
    const bytes = new Uint8Array(await readFile(target));
    const headers: Record<string, string> = {
      "Content-Type": type,
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    };
    if (type === "image/svg+xml") {
      headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
    }
    return new Response(bytes, { status: 200, headers });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
