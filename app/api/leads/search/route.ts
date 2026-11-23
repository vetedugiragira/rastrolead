import { searchDemoLeads } from "@/lib/demo-leads";
import { getLeadSource, parseLeadSearch } from "@/lib/leads";
import { GooglePlacesError, searchGoogleLeads } from "@/lib/places";
import { putLeads } from "@/lib/store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const search = parseLeadSearch(await request.json().catch(() => undefined));
  if (!search) {
    return Response.json(
      { error: "Confira a localização, o raio, o status digital e a nota mínima (de 1 a 5)." },
      { status: 400 },
    );
  }

  const source = getLeadSource();
  try {
    const leads = source === "google" ? await searchGoogleLeads(search) : searchDemoLeads(search);
    return Response.json({ leads: putLeads(leads), source });
  } catch (error) {
    if (error instanceof GooglePlacesError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Falha ao buscar leads", error);
    return Response.json({ error: "Não foi possível concluir a busca." }, { status: 500 });
  }
}
