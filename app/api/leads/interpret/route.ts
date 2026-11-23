import { interpretSearch, maxSearchPromptLength } from "@/lib/search-assistant";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => undefined) as { prompt?: unknown } | undefined;
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > maxSearchPromptLength) {
    return Response.json(
      { error: `Descreva a busca em até ${maxSearchPromptLength} caracteres.` },
      { status: 400 },
    );
  }
  return Response.json(await interpretSearch(prompt));
}
