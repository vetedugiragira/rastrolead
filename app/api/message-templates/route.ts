import { parseMessageTemplate } from "@/lib/message-templates";
import { createMessageTemplate, listMessageTemplates } from "@/lib/store";

export const runtime = "nodejs";

export function GET() {
  return Response.json({ templates: listMessageTemplates() });
}

export async function POST(request: Request) {
  const fields = parseMessageTemplate(await request.json().catch(() => null));
  if (!fields) return Response.json({ error: "Preencha o nome e o texto do template dentro dos limites." }, { status: 400 });
  return Response.json({ template: createMessageTemplate(fields) }, { status: 201 });
}
