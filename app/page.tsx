import { isGooglePlacesConfigured } from "@/lib/leads";
import { Dashboard } from "@/components/dashboard";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <Dashboard
      googleEnabled={isGooglePlacesConfigured()}
      pagespeedEnabled={Boolean(process.env.GOOGLE_PAGESPEED_API_KEY?.trim())}
      aiEnabled={Boolean(process.env.OPENAI_API_KEY)}
      accessEnabled={Boolean(process.env.RASTROLEAD_ACCESS_PASSWORD)}
    />
  );
}
