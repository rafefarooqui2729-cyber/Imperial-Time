import { z } from "zod";
import { MAX_PRODUCT_IMAGES, mergeUniqueProductImages } from "@/lib/utils";

export const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const hexColorRegex = /^#[0-9a-fA-F]{6}$/;

const colorSlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Colour slug is required")
  .max(60, "Colour slug is too long")
  .regex(slugRegex, "Invalid colour slug format");

const mediaUrl = z
  .string()
  .trim()
  .max(500)
  .regex(
    /^(\/api\/media\/[a-zA-Z0-9.-]+|\/images\/[a-zA-Z0-9._-]+|https:\/\/[^\s"'<>]+)$/,
    "Must be an uploaded file, a /images path or an https URL",
  );

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => (v ? v : null));

const boolInput = z.preprocess(
  (v) => (typeof v === "string" ? v === "true" || v === "1" : v),
  z.boolean(),
);

export const productInput = z.object({
  name: z.string().trim().min(2, "Name is required").max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(120)
    .regex(slugRegex, "Slug may contain lowercase letters, numbers and hyphens only")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  reference: optionalText(80),
  brandId: z.coerce.number().int().positive("Select a brand"),
  categoryId: z
    .union([z.null(), z.literal(""), z.coerce.number().int().positive()])
    .optional()
    .transform((v) => (v === "" || v === null || v === undefined ? null : v)),
  price: z
    .union([z.null(), z.literal(""), z.coerce.number().min(0).max(1_000_000_000)])
    .optional()
    .transform((v) => (v === "" || v === null || v === undefined ? null : v)),
  description: z.string().trim().max(6000).default(""),
  images: z
    .array(mediaUrl)
    .default([])
    .transform((arr) => [...new Set(arr)]),
  colors: z
    .array(colorSlugSchema)
    .max(50, "Select at most 50 colours")
    .default([])
    .transform((arr) => [...new Set(arr)]),
  colorImages: z
    .record(colorSlugSchema, mediaUrl)
    .default({}),
  model3d: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((v) => (v ? v : null))
    .refine(
      (v) =>
        v === null ||
        v === "dev:placeholder" ||
        /^(\/api\/media\/[a-zA-Z0-9.-]+\.glb|\/models\/[a-zA-Z0-9._-]+\.glb|https:\/\/[^\s"'<>]+)$/.test(v),
      "3D model must be an uploaded .glb, a /models path, an https URL or dev:placeholder",
    ),
  specifications: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        value: z.string().trim().min(1).max(200),
      }),
    )
    .max(30)
    .default([]),
  availability: z.enum(["available", "limited", "on_request"]).default("available"),
  soldOut: boolInput.default(false),
  featured: boolInput.default(false),
})
  .superRefine((val, ctx) => {
    const allowedColors = new Set(val.colors);
    for (const k of Object.keys(val.colorImages)) {
      if (!allowedColors.has(k)) {
        ctx.addIssue({
          code: "custom",
          path: ["colorImages", k],
          message: `Colour image for "${k}" must correspond to a selected colour.`,
        });
      }
    }
    const merged = mergeUniqueProductImages(val.images, val.colorImages);
    if (merged.length > MAX_PRODUCT_IMAGES) {
      ctx.addIssue({
        code: "custom",
        path: ["images"],
        message: `A product can have at most ${MAX_PRODUCT_IMAGES} unique images, including colour-specific images.`,
      });
    }
  })
  .transform((val) => ({
    ...val,
    images: mergeUniqueProductImages(val.images, val.colorImages),
  }));

export type ProductInput = z.infer<typeof productInput>;

export const colorCreateInput = z.object({
  name: z.string().trim().min(2, "Colour name must be at least 2 characters").max(60, "Colour name must be 60 characters or fewer"),
  hex: z
    .string()
    .trim()
    .regex(hexColorRegex, "HEX colour must use #RRGGBB format, e.g. #34383D")
    .transform((v) => v.toLowerCase()),
});

export const colorUpdateInput = colorCreateInput;

export const productPatch = z
  .object({ featured: z.boolean(), soldOut: z.boolean(), availability: z.enum(["available", "limited", "on_request"]) })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const taxonomyInput = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(96)
    .regex(slugRegex, "Slug may contain lowercase letters, numbers and hyphens only")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  description: z.string().trim().max(2000).default(""),
  logoUrl: mediaUrl.nullish().transform((v) => (v ? v : null)),
});

export const loginInput = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === "" || /^https:\/\/[^\s"'<>]+$/i.test(v),
    "Use a full https:// URL, or leave the field empty",
  );

export const settingsInput = z.object({
  whatsappNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s+()-]/g, ""))
    .refine((v) => v === "" || /^\d{7,15}$/.test(v), "Use international format, digits only (7–15 digits)"),
  contactEmail: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address, or leave empty"),
  instagramUrl: optionalHttpsUrl,
  facebookUrl: optionalHttpsUrl,
  seoDescription: z.string().trim().max(320).default(""),
  heroIntro: z.string().trim().max(400).default(""),
});
