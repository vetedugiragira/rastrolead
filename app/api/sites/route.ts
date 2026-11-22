import { getLead, getSiteByLeadId, listSites, saveSite } from "../../../lib/store";
import { ensureDemoLeads } from "../../../lib/leads";
import { hydrateGoogleLead } from "../../../lib/places";
import { createDemoSite } from "../../../lib/site";

export const runtime = "nodejs";

export function GET() {
  return Response.json({ sites: listSites() });
}

export async function POST(request: Request) {
  let leadId: unknown;
  try {
    const body = await request.json() as { leadId?: unknown } | null;
    leadId = body?.leadId;
  } catch {
    return Response.json({ error: "Envie um identificador de lead válido." }, { status: 400 });
  }

  if (typeof leadId !== "string" || leadId.length < 1 || leadId.length > 300) {
    return Response.json({ error: "Envie um identificador de lead válido." }, { status: 400 });
  }

  ensureDemoLeads();
  const savedLead = getLead(leadId);
  if (!savedLead) return Response.json({ error: "Lead não encontrado." }, { status: 404 });

  const existing = getSiteByLeadId(leadId);
  if (existing) return Response.json({ site: existing, lead: savedLead });
  const enriched = savedLead.source === "google"
    ? await hydrateGoogleLead(savedLead).catch(() => savedLead)
    : savedLead;
  const site = saveSite(await createDemoSite(enriched), { insertOnly: true });
  return Response.json({ site, lead: getLead(leadId) || savedLead }, { status: 201 });
}
