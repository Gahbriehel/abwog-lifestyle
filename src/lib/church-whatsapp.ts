import "server-only";
import { getChurchContact } from "./dove";
import { toE164 } from "./phone";
import { waMeUrl } from "./whatsapp";

/**
 * The church's WhatsApp number (E.164), or null when none is configured.
 * Uses the number saved in Dove settings. CHURCH_WHATSAPP_NUMBER is only a fallback
 * for when Dove has no number or can't be reached; the link is optional, so never throw.
 */
export async function getChurchWhatsappNumber(): Promise<string | null> {
  let number: string | null = null;
  try {
    number = (await getChurchContact()).whatsappNumber;
  } catch {
    // fall through to the env fallback
  }
  if (!number && process.env.CHURCH_WHATSAPP_NUMBER) number = toE164(process.env.CHURCH_WHATSAPP_NUMBER);
  return number;
}

/** A wa.me link with prefilled text, or undefined when there is no number. */
export async function getChurchWhatsappUrl(text: string): Promise<string | undefined> {
  const number = await getChurchWhatsappNumber();
  return number ? waMeUrl(number, text) : undefined;
}
