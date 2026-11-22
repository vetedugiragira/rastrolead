import { missingPhotoMessage } from "@/lib/establishment-photo";
import { getSiteBySlug, updateSite } from "../../../../lib/store";
import { parseSiteEdits } from "../../../../lib/site";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const site = getSiteBySlug(slug);
  if (!site) return Response.json({ error: "Site não encontrado." }, { status: 404 });
  return Response.json({ site });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { slug } = await params;
  let changes: ReturnType<typeof parseSiteEdits>;
  try {
    changes = parseSiteEdits(await request.json());
  } catch (error) {
    const message = error instanceof SyntaxError
      ? "Envie os dados do site em JSON."
      : error instanceof Error ? error.message : "Confira os dados do site.";
    return Response.json({ error: message }, { status: 400 });
  }

  try {
    const site = Object.keys(changes).length ? updateSite(slug, changes) : getSiteBySlug(slug);
    if (!site) return Response.json({ error: "Site não encontrado." }, { status: 404 });
    return Response.json({ site });
  } catch (error) {
    if (error instanceof Error && error.message === missingPhotoMessage) {
      return Response.json({ error: missingPhotoMessage }, { status: 422 });
    }
    throw error;
  }
}
