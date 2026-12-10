// Idempotent seed: inserts SAMPLE data only when the catalogue is empty.
// Run: npm run db:seed   (requires DATABASE_URL; schema must be migrated first)
import "dotenv/config";
import pg from "pg";

const url = process.env.DATABASE_URL?.trim();
if (!url) throw new Error("DATABASE_URL is required (see .env.example)");

const pool = new pg.Pool({ connectionString: url });
const sampleNote = "Sample catalogue entry for layout purposes. Replace or delete it from the admin dashboard.";

/** Returns an existing taxonomy id by slug/name, or inserts it and returns the new id. */
async function ensureTaxonomy(table, name, slug, description = "") {
  const find = `select id from ${table} where slug = $1 or name = $2 limit 1`;
  const found = await pool.query(find, [slug, name]);
  if (found.rows[0]) return found.rows[0].id;

  const hasDescription = table === "brands";
  const columns = hasDescription ? "(name, slug, description)" : "(name, slug)";
  const placeholders = hasDescription ? "($1, $2, $3)" : "($1, $2)";
  const params = hasDescription ? [name, slug, description] : [name, slug];
  const inserted = await pool.query(
    `insert into ${table} ${columns} values ${placeholders} on conflict do nothing returning id`,
    params,
  );
  if (inserted.rows[0]) return inserted.rows[0].id;

  // A concurrent/conflicting insert happened; re-read instead of returning undefined.
  const again = await pool.query(find, [slug, name]);
  if (!again.rows[0]) throw new Error(`Could not resolve ${table} id for ${slug}`);
  return again.rows[0].id;
}

try {
  const { rows } = await pool.query("select count(*)::int as n from products");
  if (rows[0].n > 0) {
    console.log("Catalogue already has products — seed skipped.");
  } else {
    const brands = [
      ["Rolex", "rolex", "A house defined by robust, enduring design."],
      ["Omega", "omega", "Swiss watchmaking with a long tradition of precision."],
      ["Seiko", "seiko", "Japanese horology from everyday classics to fine craft."],
      ["Jacob & Co.", "jacob-and-co", "Avant-garde, high-complication timepieces."],
      [
        "Imperial Atelier",
        "imperial-atelier",
        "A demonstration house for studio pieces. Not a commercial watchmaker; used to show how the catalogue presents licensed 3D models.",
      ],
    ];
    const brandIds = new Map();
    for (const [name, slug, description] of brands) {
      brandIds.set(slug, await ensureTaxonomy("brands", name, slug, description));
    }

    const categories = [
      ["Dive", "dive"],
      ["Dress", "dress"],
      ["Chronograph", "chronograph"],
      ["Skeleton", "skeleton"],
    ];
    const categoryIds = new Map();
    for (const [name, slug] of categories) {
      categoryIds.set(slug, await ensureTaxonomy("categories", name, slug));
    }

    const items = [
      ["Sample Steel Diver", "sample-steel-diver", "rolex", "dive", 9800, ["/images/sample-1.jpg"], true, false, null, "available",
        [["Case", "Stainless steel"], ["Water resistance", "Sample value"]]],
      ["Sample Gold Dress Watch", "sample-gold-dress-watch", "omega", "dress", 14500, ["/images/sample-2.jpg"], true, false, null, "available", [["Case", "Yellow gold"]]],
      ["Sample Skeleton Chronograph", "sample-skeleton-chronograph", "jacob-and-co", "skeleton", null, ["/images/sample-3.jpg"], true, false, null, "on_request", []],
      ["Sample Rose Gold Minimal", "sample-rose-gold-minimal", "seiko", "dress", 3200, ["/images/sample-4.jpg"], true, false, null, "limited", []],
      ["Sample Sold Piece", "sample-sold-piece", "omega", "chronograph", 6100, ["/images/sample-1.jpg"], false, true, null, "available", []],
      [
        "The Steel Chronograph",
        "steel-chronograph",
        "imperial-atelier",
        "chronograph",
        null,
        ["/images/steel-chronograph-render.webp"],
        true,
        false,
        "/models/imperial-chronograph-v2.glb",
        "on_request",
        [
          ["Presentation", "Interactive studio sample — not offered for sale"],
          ["Case", "Stainless steel, 41 mm (per source model)"],
          ["Complication", "Chronograph with three counters"],
          ["3D model", "Innerscene CC0 1.0 — generic, unbranded chronograph"],
        ],
      ],
    ];

    const descriptions = {
      "steel-chronograph":
        "A studio sample used to demonstrate the catalogue's 3D viewer. It is a licensed, generic steel chronograph — not an exact representation of a branded watch, and it is not offered for sale. The photographs and 3D model come from the same CC0 asset so the presentation stays honest.",
    };

    for (const [name, slug, brand, category, price, images, featured, soldOut, model, availability, specs] of items) {
      await pool.query(
        `insert into products (name, slug, brand_id, category_id, price, description, images, model_3d, specifications, availability, sold_out, featured)
         values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9::jsonb,$10,$11,$12) on conflict do nothing`,
        [name, slug, brandIds.get(brand), categoryIds.get(category), price, descriptions[slug] ?? sampleNote, JSON.stringify(images), model,
          JSON.stringify(specs.map(([label, value]) => ({ label, value }))), availability, soldOut, featured],
      );
    }
    console.log("Seeded sample brands, categories and products.");
  }
} finally {
  await pool.end();
}
