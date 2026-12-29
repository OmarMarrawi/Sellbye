import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Full category tree for the pickers and filters.
 *
 * Rows are read from the Category table (seeded from
 * src/lib/category-tree.ts) and assembled into a tree by `path`. Rows that
 * predate the tree (path === "") fall back to a flat top-level node, so an
 * un-migrated database still returns usable data.
 */
export async function GET() {
  try {
    const rows = await db.category.findMany({
      include: {
        _count: { select: { listings: { where: { status: "active" } } } },
      },
    });

    const nodes = rows
      .map((c) => {
        let names: Record<string, string> = {};
        try {
          const parsed = JSON.parse(c.names || "{}");
          if (parsed && typeof parsed === "object") names = parsed;
        } catch {
          // Ignore malformed JSON; fall back to the plain name.
        }
        const path = c.path || c.slug;
        const node: {
          id: string;
          slug: string;
          name: string;
          names: Record<string, string>;
          icon: string;
          path: string;
          depth: number;
          count: number;
          children: (typeof node)[];
        } = {
          id: c.id,
          slug: c.slug,
          name: names.en ?? c.name,
          names,
          icon: c.icon,
          path,
          depth: c.depth || 1,
          count: c._count.listings,
          children: [],
        };
        return node;
      })
      .sort((a, b) => a.path.localeCompare(b.path));

    type Node = (typeof nodes)[number];
    const byPath = new Map<string, Node>();
    for (const n of nodes) byPath.set(n.path, n);

    const roots: Node[] = [];
    for (const n of nodes) {
      const parentPath = n.path.split("/").slice(0, -1).join("/");
      const parent = parentPath ? byPath.get(parentPath) : undefined;
      if (parent) parent.children.push(n);
      else roots.push(n);
    }

    return NextResponse.json({ categories: roots });
  } catch (error) {
    console.error("GET /api/categories failed", error);
    return NextResponse.json({ error: "Could not load categories" }, { status: 500 });
  }
}
