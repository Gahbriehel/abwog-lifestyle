import "server-only";
import { getChurchContact } from "./dove";
import { toE164 } from "./phone";
import { waMeUrl } from "./whatsapp";

/**
 * A wa.me link to the church's WhatsApp, or undefined when none is configured.
 * Uses the number saved in Dove settings. CHURCH_WHATSAPP_NUMBER is only a fallback
 * for when Dove has no number or can't be reached; the link is optional, so never throw.
 */
export async function getChurchWhatsappUrl(text: string): Promise<string | undefined> {
  let number: string | null = null;
  try {
    number = (await getChurchContact()).whatsappNumber;
  } catch {
    // fall through to the env fallback
  }
  if (!number && process.env.CHURCH_WHATSAPP_NUMBER) number = toE164(process.env.CHURCH_WHATSAPP_NUMBER);
  return number ? waMeUrl(number, text) : undefined;
}
