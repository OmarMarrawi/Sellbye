/**
 * Image upload storage for native clients.
 *
 * Files are validated by magic bytes (never by the client-supplied name or
 * MIME type), stored under UUID names in UPLOAD_DIR (default ./uploads) and
 * served back through /api/uploads/[name] with nosniff + immutable caching.
 */
import { randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { NextRequest } from "next/server";

export const MAX_UPLOAD_FILES = 6;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type ImageKind = { ext: "jpg" | "png" | "webp"; mime: string };

const UPLOAD_NAME_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function uploadDir(): string {
  const configured = process.env.UPLOAD_DIR?.trim();
  // Runtime data directory: opt out of Next's file tracing so the whole
  // project is not bundled into .next/standalone.
  return path.resolve(/*turbopackIgnore: true*/ configured || path.join(process.cwd(), "uploads"));
}

export function detectImageKind(bytes: Uint8Array): ImageKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (bytes.length >= PNG_MAGIC.length && PNG_MAGIC.every((b, i) => bytes[i] === b)) {
    return { ext: "png", mime: "image/png" };
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

export function isUploadName(name: string): boolean {
  return UPLOAD_NAME_RE.test(name);
}

export function mimeForUploadName(name: string): string | null {
  if (!isUploadName(name)) return null;
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export async function saveUpload(bytes: Uint8Array, kind: ImageKind): Promise<string> {
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  const name = `${randomUUID()}.${kind.ext}`;
  await writeFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ dir, name), bytes);
  return name;
}

export async function readUpload(
  name: string,
): Promise<{ bytes: Uint8Array; mime: string } | null> {
  const mime = mimeForUploadName(name);
  if (!mime) return null;
  try {
    const bytes = await readFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ uploadDir(), name));
    return { bytes: new Uint8Array(bytes), mime };
  } catch {
    return null;
  }
}

/**
 * Public origin used to build absolute upload URLs. Prefers PUBLIC_BASE_URL,
 * otherwise derives it from the request (honouring reverse-proxy headers).
 */
export function publicBaseUrl(req: NextRequest): string {
  const configured = process.env.PUBLIC_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const forwardedProto = req.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const proto = forwardedProto || req.nextUrl.protocol.replace(/:$/, "");
  const host = forwardedHost || req.headers.get("host") || req.nextUrl.host;
  return `${proto}://${host}`;
}
