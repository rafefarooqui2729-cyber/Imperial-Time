
export const dynamic = "force-dynamic";

export async function GET() {
  if (process.env.DEMO_MODE === "true") {
    return Response.json({
      ok: true,
      mode: "demo",
      database: "not configured",
    });
  }

  try {
    const { db } = await import("@/db");
    const { sql } = await import("drizzle-orm");

    await db.execute(sql`select 1`);

    return Response.json({ ok: true, database: "connected" });
  } catch {
    return Response.json({ ok: false, database: "disconnected" }, { status: 500 });
  }
}
