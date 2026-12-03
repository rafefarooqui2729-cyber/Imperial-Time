import SettingsForm from "@/components/admin/SettingsForm";
import { getWhatsappNumber } from "@/lib/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  return (
    <div>
      <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">Settings</h1>
      <SettingsForm whatsapp={await getWhatsappNumber()} />
    </div>
  );
}
