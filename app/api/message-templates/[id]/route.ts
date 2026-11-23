import { parseMessageTemplate } from "@/lib/message-templates";
import { updateMessageTemplate } from "@/lib/store";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fields = parseMessageTemplate(await request.json().catch(() => null));
  if (!fields) return Response.json({ error: "Preencha o nome e o texto do template dentro dos limites." }, { status: 400 });
  const template = updateMessageTemplate(id, fields);
  if (!template) return Response.json({ error: "Template não encontrado." }, { status: 404 });
  return Response.json({ template });
}
