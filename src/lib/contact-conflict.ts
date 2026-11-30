import { toE164 } from "./phone";

/** The contact detail Dove refused with CONTACT_ALREADY_REGISTERED. */
export type ContactField = "email" | "phone";

export function isContactField(value: unknown): value is ContactField {
  return value === "email" || value === "phone";
}

type Contact = { email?: string | null; phone?: string | null };

const sameEmail = (a?: string | null, b?: string | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

const samePhone = (a?: string | null, b?: string | null) =>
  (a ? (toE164(a) ?? a.trim()) : "") === (b ? (toE164(b) ?? b.trim()) : "");

/**
 * Which field caused the conflict, for when Dove doesn't say. A value the person already has can't
 * belong to someone else, so only a filled-in, changed field can be the culprit. Null when both changed.
 */
export function inferConflictField(submitted: Contact, saved: Contact): ContactField | null {
  const candidates: ContactField[] = [];
  if (submitted.email?.trim() && !sameEmail(submitted.email, saved.email)) candidates.push("email");
  if (submitted.phone?.trim() && !samePhone(submitted.phone, saved.phone)) candidates.push("phone");
  return candidates.length === 1 ? candidates[0] : null;
}

/** Never says who owns the value. Offers "leave it blank" only when the other contact is filled in. */
export function contactTakenMessage(field: ContactField | null, submitted: Contact): string {
  if (field === "phone") {
    return `This phone number is already on another member's profile. Please use a different number${
      submitted.email?.trim() ? ", or leave it blank" : ""
    }.`;
  }
  if (field === "email") {
    return `This email address is already on another member's profile. Please use a different email${
      submitted.phone?.trim() ? ", or leave it blank" : ""
    }.`;
  }
  return "This email or phone number is already registered. Please use a different one.";
}
