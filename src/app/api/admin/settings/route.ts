import { NextResponse } from "next/server";
import { readJson, withAdmin } from "@/lib/api";
import { saveSiteSettings } from "@/lib/settings";
import { settingsInput } from "@/lib/validation";

export const PUT = withAdmin(async (req) => {
  const input = settingsInput.parse(await readJson(req));
  await saveSiteSettings(input);
  return NextResponse.json({ ok: true });
});
