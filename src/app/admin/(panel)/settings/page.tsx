import SettingsForm from "@/components/admin/SettingsForm";
import { getSiteSettings } from "@/lib/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  return (
    <div>
      <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">Settings</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone">
        These values are used across the public catalogue, enquiry links and search metadata. Leave a field empty to hide it.
      </p>
      <SettingsForm settings={await getSiteSettings()} />
    </div>
  );
}
