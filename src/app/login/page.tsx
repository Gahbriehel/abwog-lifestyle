import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { Screen } from "@/components/ui/Screen";
import { getChurchWhatsappUrl } from "@/lib/church-whatsapp";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

const REQUEST_LINK_TEXT =
  "Hello, I'd like a link to set up my profile on the church app. My name is ";

export default async function LoginPage() {
  // Without a church WhatsApp number, the button simply doesn't show.
  const whatsappUrl = await getChurchWhatsappUrl(REQUEST_LINK_TEXT);
  return (
    <Screen>
      <LoginForm whatsappUrl={whatsappUrl} />
    </Screen>
  );
}
