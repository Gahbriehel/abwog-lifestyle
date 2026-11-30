import { describe, expect, it } from "vitest";
import { contactTakenMessage, inferConflictField } from "./contact-conflict";

describe("inferConflictField", () => {
  it("blames the phone when only the phone is new (the email is already theirs)", () => {
    const saved = { email: "antonia@example.com", phone: null };
    expect(inferConflictField({ email: "Antonia@example.com ", phone: "915 784 3463" }, saved)).toBe("phone");
  });

  it("blames the email when only the email changed", () => {
    const saved = { email: "old@example.com", phone: "+2348034567890" };
    expect(inferConflictField({ email: "new@example.com", phone: "0803 456 7890" }, saved)).toBe("email");
  });

  it("can't tell when both changed, and ignores blank fields", () => {
    expect(inferConflictField({ email: "a@example.com", phone: "8034567890" }, { email: null, phone: null })).toBeNull();
    expect(inferConflictField({ email: "", phone: "8034567890" }, { email: null, phone: null })).toBe("phone");
  });
});

describe("contactTakenMessage", () => {
  it("suggests leaving the field blank only when the other contact is filled in", () => {
    expect(contactTakenMessage("phone", { email: "a@example.com", phone: "8034567890" })).toBe(
      "This phone number is already on another member's profile. Please use a different number, or leave it blank.",
    );
    expect(contactTakenMessage("email", { email: "a@example.com", phone: "" })).toBe(
      "This email address is already on another member's profile. Please use a different email.",
    );
  });

  it("stays generic when the field is unknown", () => {
    expect(contactTakenMessage(null, {})).toBe("This email or phone number is already registered. Please use a different one.");
  });
});
