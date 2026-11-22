import type { Lead } from "./types";

export function brazilianPhone(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^[+\d\s().-]{1,40}$/.test(value.trim())) return;
  const digits = value.replace(/\D/g, "");
  const national = digits.length > 11 ? digits.replace(/^55/, "") : digits;
  if (value.trim().startsWith("+") && !(digits.startsWith("55") && digits.length > 11)) return;
  if (!/^[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(national)) return;
  return `55${national}`;
}

export function whatsappLink(lead: Lead, message?: string) {
  const number = lead.source !== "demo" ? brazilianPhone(lead.whatsapp) : undefined;
  if (number) return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
