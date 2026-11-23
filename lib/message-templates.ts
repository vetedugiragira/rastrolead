import { brazilianPhone } from "./contact";
import type { Lead } from "./types";

export type MessageTemplate = { id: string; name: string; body: string };

export const templateVariables = ["nome_empresa", "cidade", "categoria", "telefone"] as const;

type TemplateVariable = (typeof templateVariables)[number];

export const templateLimits = { name: 80, body: 4000 };

export function parseMessageTemplate(value: unknown) {
  if (!value || typeof value !== "object" || !("name" in value) || !("body" in value)) return;
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const body = typeof value.body === "string" ? value.body.trim() : "";
  if (!name || !body || name.length > templateLimits.name || body.length > templateLimits.body) return;
  return { name, body };
}

export function personalizeTemplate(body: string, lead?: Lead) {
  if (!lead) return { text: body, missing: [] };
  const whatsapp = brazilianPhone(lead.whatsapp);
  const values: Record<TemplateVariable, string | undefined> = {
    nome_empresa: lead.name,
    cidade: lead.city,
    categoria: lead.category,
    telefone: lead.phone?.trim() || (whatsapp ? `+${whatsapp}` : undefined),
  };
  const missing = new Set<string>();
  const text = body.replace(/\{(nome_empresa|cidade|categoria|telefone)\}/g, (token, variable: TemplateVariable) => {
    const value = values[variable]?.trim();
    if (value) return value;
    missing.add(token);
    return token;
  });
  return { text, missing: [...missing] };
}
