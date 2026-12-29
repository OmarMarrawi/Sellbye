/**
 * Seed (or refresh) the localized category tree.
 *
 * Run: bun prisma/seed-categories.ts
 *
 * Idempotent: existing rows are matched by `slug` and updated in place, so
 * listings that already point at a category keep working. Rows that are no
 * longer part of the tree are reported but never deleted.
 */
import { PrismaClient } from "@prisma/client";
import {
  ALL_CATEGORY_NODES,
  listingCategorySlug,
} from "../src/lib/category-tree";

const db = new PrismaClient();

async function main() {
  let created = 0;
  let updated = 0;

  for (const node of ALL_CATEGORY_NODES) {
    const slug = listingCategorySlug(node);
    const data = {
      name: node.names.en,
      icon: node.icon,
      path: node.path.join("/"),
      depth: node.depth,
      names: JSON.stringify(node.names),
    };

    const existing = await db.category.findUnique({ where: { slug } });
    if (existing) {
      await db.category.update({ where: { slug }, data });
      updated++;
    } else {
      await db.category.create({ data: { slug, ...data } });
      created++;
    }
  }

  const known = new Set(ALL_CATEGORY_NODES.map(listingCategorySlug));
  const all = await db.category.findMany({ select: { slug: true } });
  const orphans = all.filter((c) => !known.has(c.slug)).map((c) => c.slug);

  console.log(
    `Categories: ${created} created, ${updated} updated, ${ALL_CATEGORY_NODES.length} total.`,
  );
  if (orphans.length) {
    console.log(`Not part of the tree (left untouched): ${orphans.join(", ")}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
