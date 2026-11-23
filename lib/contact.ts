import type { Lead } from "./types";

export function brazilianPhone(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^[+\d\s().-]{1,40}$/.test(value.trim())) return;
  const digits = value.replace(/\D/g, "");
  const national = digits.length > 11 ? digits.replace(/^55/, "") : digits;
  if (value.trim().startsWith("+") && !(digits.startsWith("55") && digits.length > 11)) return;
  if (!/^[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(national)) return;
  return `55${national}`;
}

function chatLink(number: string, message?: string) {
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

export function whatsappLink(lead: Lead, message?: string) {
  const number = lead.source !== "demo" ? brazilianPhone(lead.whatsapp) : undefined;
  if (number) return chatLink(number, message);
}

// Keep the Google telephone fallback in operator screens. Public previews use confirmed contacts.
export function businessWhatsApp(lead: Lead, message?: string) {
  const confirmed = whatsappLink(lead, message);
  if (confirmed) return { href: confirmed, confirmed: true };
  if (lead.source !== "google" || lead.whatsapp === "") return;
  const number = brazilianPhone(lead.phone);
  if (number) return { href: chatLink(number, message), confirmed: false };
}
