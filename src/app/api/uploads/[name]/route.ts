import { NextRequest, NextResponse } from "next/server";
import { readUpload } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ name: string }> };

/** Serve an uploaded listing image. Names are validated UUID file names. */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { name } = await params;
    const file = await readUpload(name);
    if (!file) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return new NextResponse(file.bytes as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": file.mime,
        "Content-Length": String(file.bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline",
      },
    });
  } catch (error) {
    console.error("GET /api/uploads/[name] failed", error);
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
}
