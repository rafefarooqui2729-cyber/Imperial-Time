CREATE TABLE "product_colors" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"hex" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "product_colors_slug_uq" ON "product_colors" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "product_colors_name_lower_uq" ON "product_colors" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX "product_colors_created_idx" ON "product_colors" USING btree ("created_at");