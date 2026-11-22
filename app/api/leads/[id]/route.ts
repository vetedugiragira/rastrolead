import { ensureDemoLeads, isStage } from "@/lib/leads";
import { brazilianPhone } from "@/lib/contact";
import { getLead, setLeadStage, setLeadWhatsApp } from "@/lib/store";

type Context = { params: Promise<{ id: string }> };

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: Context) {
  const { id } = await context.params;
  ensureDemoLeads();
  const lead = getLead(id);
  if (!lead) return Response.json({ error: "Lead não encontrado." }, { status: 404 });
  return Response.json({ lead });
}

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  const data = await request.json().catch(() => undefined) as { stage?: unknown; whatsapp?: unknown } | undefined;
  if (data && Object.hasOwn(data, "whatsapp")) {
    const number = data.whatsapp === "" ? "" : brazilianPhone(data.whatsapp);
    if (number === undefined) return Response.json({ error: "Informe um número brasileiro válido com DDD." }, { status: 400 });
    const lead = setLeadWhatsApp(id, number);
    if (!lead) return Response.json({ error: "Lead real não encontrado." }, { status: 404 });
    return Response.json({ lead });
  }
  if (!isStage(data?.stage)) {
    return Response.json({ error: "Selecione uma etapa válida do pipeline." }, { status: 400 });
  }
  ensureDemoLeads();
  const lead = setLeadStage(id, data.stage);
  if (!lead) return Response.json({ error: "Lead não encontrado." }, { status: 404 });
  return Response.json({ lead });
}
