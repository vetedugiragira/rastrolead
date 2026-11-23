import { randomUUID } from "node:crypto";
import { brazilianPhone } from "@/lib/contact";
import { isGooglePlacesConfigured } from "@/lib/leads";
import { listLeads, putLeads } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const source = isGooglePlacesConfigured() ? "google" : "unconfigured";
  return Response.json({ leads: listLeads(), source });
}


export async function POST(request: Request) {
  const data = await request.json().catch(() => null);
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  const category = typeof data?.category === "string" ? data.category.trim() : "";
  const city = typeof data?.city === "string" ? data.city.trim() : "";
  const address = typeof data?.address === "string" ? data.address.trim() : "";
  const whatsapp = brazilianPhone(data?.whatsapp);
  if (!name || name.length > 120 || !category || category.length > 100 ||
      !city || city.length > 120 || address.length > 220 || !whatsapp) {
    return Response.json({ error: "Informe nome, segmento, cidade e um WhatsApp válido com DDD." }, { status: 400 });
  }
  const [lead] = putLeads([{
    id: `manual-${randomUUID()}`, source: "manual", stage: "found", name, category, city,
    address, whatsapp, digitalStatus: "no-site",
  }]);
  return Response.json({ lead }, { status: 201 });
}
