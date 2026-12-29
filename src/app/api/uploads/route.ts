import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/http";
import {
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_FILES,
  detectImageKind,
  publicBaseUrl,
  saveUpload,
  type ImageKind,
} from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Upload up to 6 listing images (multipart field "images"), return their URLs. */
export async function POST(req: NextRequest) {
  const limited = enforceRateLimit(req, "uploads", 40, 10 * 60_000);
  if (limited) return limited;

  try {
    const form = await req.formData().catch(() => null);
    if (!form) {
      return NextResponse.json({ error: "invalid_form" }, { status: 400 });
    }
    const entries = form
      .getAll("images")
      .filter((entry): entry is File => typeof entry === "object" && entry !== null && "arrayBuffer" in entry);
    if (entries.length === 0) {
      return NextResponse.json({ error: "no_images" }, { status: 400 });
    }
    if (entries.length > MAX_UPLOAD_FILES) {
      return NextResponse.json({ error: "too_many_images" }, { status: 400 });
    }

    // Validate everything before writing so a bad file never leaves orphans.
    const accepted: { bytes: Uint8Array; kind: ImageKind }[] = [];
    for (const file of entries) {
      if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ error: "image_too_large" }, { status: 413 });
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const kind = detectImageKind(bytes);
      if (!kind) {
        return NextResponse.json({ error: "unsupported_image_type" }, { status: 415 });
      }
      accepted.push({ bytes, kind });
    }

    const base = publicBaseUrl(req);
    const names: string[] = [];
    for (const item of accepted) {
      names.push(await saveUpload(item.bytes, item.kind));
    }
    return NextResponse.json(
      { urls: names.map((name) => `${base}/api/uploads/${name}`) },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/uploads failed", error);
    return NextResponse.json({ error: "upload_failed" }, { status: 500 });
  }
}
