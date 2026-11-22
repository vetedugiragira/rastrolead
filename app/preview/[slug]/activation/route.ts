import { requestSiteActivation } from "../../../../lib/store";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function POST(request: Request, { params }: RouteContext) {
  const fetchSite = request.headers.get("Sec-Fetch-Site");
  if (fetchSite === "cross-site" || fetchSite === "same-site") {
    return Response.json({ error: "Solicite a ativação pela própria prévia." }, { status: 403 });
  }

  const { slug } = await params;
  const site = requestSiteActivation(slug);
  if (!site) return Response.json({ error: "Prévia não encontrada." }, { status: 404 });
  return new Response(null, {
    status: 303,
    headers: { Location: `/preview/${encodeURIComponent(slug)}?ativacao=solicitada#ativar` },
  });
}
