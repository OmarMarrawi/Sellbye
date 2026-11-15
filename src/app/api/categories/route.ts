import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const categories = await db.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { listings: { where: { status: "active" } } } },
      },
    });
    return NextResponse.json({
      categories: categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        icon: c.icon,
        count: c._count.listings,
      })),
    });
  } catch (error) {
    console.error("GET /api/categories failed", error);
    return NextResponse.json({ error: "Could not load categories" }, { status: 500 });
  }
}
