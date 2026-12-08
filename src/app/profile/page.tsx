import type { Metadata } from "next";
import { ClaimFlow } from "@/components/onboarding/ClaimFlow";
import { getChurchWhatsappUrl } from "@/lib/church-whatsapp";
import { Screen } from "@/components/ui/Screen";

export const metadata: Metadata = {
  title: "Update your details",
  robots: { index: false },
};

const WRONG_EMAIL_TEXT =
  "Hello, I didn't get my link to set up my profile on the church app. My name is ";

export default async function ClaimPage() {
  const whatsappUrl = await getChurchWhatsappUrl(WRONG_EMAIL_TEXT);
  return (
    <Screen>
      <ClaimFlow whatsappUrl={whatsappUrl} />
    </Screen>
  );
}
