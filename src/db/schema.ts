import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type Spec = { label: string; value: string };

export const brands = pgTable(
  "brands",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    logoUrl: text("logo_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("brands_slug_uq").on(t.slug), uniqueIndex("brands_name_uq").on(t.name)],
);

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("categories_slug_uq").on(t.slug), uniqueIndex("categories_name_uq").on(t.name)],
);

export const productColors = pgTable(
  "product_colors",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    hex: text("hex").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("product_colors_slug_uq").on(t.slug),
    uniqueIndex("product_colors_name_lower_uq").on(sql`lower(${t.name})`),
    index("product_colors_created_idx").on(t.createdAt),
  ],
);

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    reference: text("reference"),
    brandId: integer("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "restrict" }),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    /** null = "price on request" */
    price: numeric("price", { precision: 14, scale: 2 }),
    description: text("description").notNull().default(""),
    /** Ordered list of image URLs. Index 0 is the primary image. */
    images: jsonb("images").$type<string[]>().notNull().default([]),
    /** Colour slugs from src/lib/colors.ts. Empty = no colour specified. */
    colors: jsonb("colors").$type<string[]>().notNull().default([]),
    /** Optional colour slug -> image URL map for variant-specific photos. */
    colorImages: jsonb("color_images").$type<Record<string, string>>().notNull().default({}),
    /** Optional GLB url. "dev:placeholder" = clearly-labelled development model. */
    model3d: text("model_3d"),
    specifications: jsonb("specifications").$type<Spec[]>().notNull().default([]),
    /** available | limited | on_request */
    availability: text("availability").notNull().default("available"),
    soldOut: boolean("sold_out").notNull().default(false),
    featured: boolean("featured").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("products_slug_uq").on(t.slug),
    index("products_brand_idx").on(t.brandId),
    index("products_category_idx").on(t.categoryId),
    index("products_featured_idx").on(t.featured),
    index("products_created_idx").on(t.createdAt),
    index("products_price_idx").on(t.price),
  ],
);

export const adminUsers = pgTable(
  "admin_users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("admin_users_email_uq").on(t.email)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
