import { readMedia } from "@/lib/media";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const buf = await readMedia(name);
  if (!buf) return new Response("Not found", { status: 404 });
  const isModel = name.endsWith(".glb");
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": isModel ? "model/gltf-binary" : "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
