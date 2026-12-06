import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function AdminIndex() {
  if (process.env.DEMO_MODE === "true") redirect("/admin/login");
  redirect("/admin/dashboard");
}
