import { parseLeadSearch } from "./leads";
import type { LeadSearch } from "./types";

export const maxSearchPromptLength = 500;
const defaultRadius = 10;

const digitalClauses = [
  ["no-site", /\b(?:sem\s+(?:site|website|p[aá]gina\s+web)|n[aã]o\s+(?:t[êe]m|possuem?)\s+(?:site|website)|site\s+n[aã]o\s+cadastrado)(?:\s+(?:pr[oó]prio|cadastrado|oficial))?\b/iu],
  ["social", /\b(?:(?:s[oó]|somente|apenas)\s+(?:nas?\s+|no\s+)?(?:redes\s+sociais|instagram|facebook)|site\s+em\s+rede\s+social)\b/iu],
  ["outdated", /\b(?:site\s+(?:lento|antigo|desatualizado|sem\s+https|com\s+http)|sem\s+https|https\s+ausente)\b/iu],
  ["active", /\b(?:com\s+)?(?:site\s+(?:ativo|seguro|com\s+https)|com\s+https)\b/iu],
] as const satisfies ReadonlyArray<readonly [LeadSearch["status"], RegExp]>;

const radiusWithContext = /\b(?:(?:em\s+um|num|no|em|dentro\s+de\s+um)\s+)?raio\s*(?:de|at[ée]|:)?\s*(\d+(?:[,.]\d+)?)\s*(km|quil[oô]metros?|metros?|m)?(?=\s|[,.;]|$)/iu;
const distance = /\b(?:(?:at[ée]|a)\s+)?(\d+(?:[,.]\d+)?)\s*(km|quil[oô]metros?|metros?|m)\b/iu;
const ratingWithContext = /\b(?:com\s+)?(?:nota|avalia[cç][aã]o)\s*(?:(acima\s+de|maior\s+que|mais\s+de|superior\s+a|>(?!=))|(?:m[ií]nima(?:\s+de)?|a\s+partir\s+de|de|pelo\s+menos|>=))?\s*(\d+(?:[,.]\d+)?)\s*(?:estrelas?)?/iu;
const stars = /\b(?:(?:(acima\s+de|maior\s+que|mais\s+de|superior\s+a)\s+|(?:a\s+partir\s+de|pelo\s+menos|no\s+m[ií]nimo)\s+))?(\d+(?:[,.]\d+)?)\s+estrelas?\b/iu;
const locationMarker = /\b(?:(?:em|no|na)\s+(?:(?:bairro|cidade|regi[aã]o|estado)\s+(?:d[aeo]\s+)?)?|(?:perto|pr[oó]xim[oa]s?)\s+d[aeo]\s+)/iu;
const cep = /\b(?:cep\s*[:\-]?\s*)?(\d{5}-?\d{3})\b/iu;
const relativeLocation = /^(?:(?:minha|meu|noss[ao]|qualquer|ess[ae]|est[ae])\s+(?:cidade|bairro|regi[aã]o|estado)|mim|aqui|perto\s+de\s+mim|cidade|bairro|regi[aã]o|estado)$/iu;
const command = /^(?:por\s+favor[ ,:]*)?(?:encontre|encontrar|busque|buscar|procure|procurar|pesquise|pesquisar|liste|listar|me\s+mostre|mostre(?:-me)?|quero(?:\s+(?:encontrar|buscar|procurar|pesquisar|ver))?|preciso\s+de)\s+(?:por\s+)?/iu;

function cleanPart(value: string) {
  return value.replace(/^[\s,;:.!?–-]+/u, "")
    .replace(/(?:[\s,;:.!?–-]+|\b(?:e|com|de|do|da|em)(?=\s*$))+$/iu, "")
    .trim();
}

function readRating(match: RegExpMatchArray | null) {
  if (!match) return undefined;
  const requested = Number(match[2].replace(",", "."));
  // Google ratings use one decimal. The filter itself is inclusive.
  const minimum = match[1] ? (Math.floor(requested * 10) + 1) / 10 : requested;
  return minimum >= 1 && minimum <= 5 ? minimum : undefined;
}

function readRadius(match: RegExpMatchArray | null) {
  if (!match) return defaultRadius;
  const amount = Number(match[1].replace(",", "."));
  const kilometers = /^m(?:etros?)?$/i.test(match[2] ?? "") ? amount / 1000 : amount;
  return Math.max(0.5, Math.min(100, kilometers));
}

function mentionedPlace(value: string) {
  const location = cleanPart(value.split(/\s+(?:(?:e\s+)?(?:com|sem)|que)\s+/iu, 1)[0]);
  return relativeLocation.test(location) ? "" : location;
}

export function interpretLocally(prompt: string): LeadSearch {
  const distanceMatch = prompt.match(radiusWithContext) || prompt.match(distance);
  const ratingMatch = prompt.match(ratingWithContext) || prompt.match(stars);
  const statusMatches = digitalClauses.filter(([, clause]) => clause.test(prompt));
  const status = statusMatches.length === 1 ? statusMatches[0][0] : "all";
  let remaining = prompt.replace(command, "");
  if (distanceMatch) remaining = remaining.replace(distanceMatch[0], " ");
  if (ratingMatch) remaining = remaining.replace(ratingMatch[0], " ");
  for (const [, clause] of statusMatches) remaining = remaining.replace(clause, " ");

  const locationMatch = remaining.match(locationMarker);
  const postalCode = remaining.match(cep);
  const locationIndex = locationMatch?.index ?? postalCode?.index;
  const locationText = locationMatch ? remaining.slice((locationMatch.index ?? 0) + locationMatch[0].length) : "";
  const location = postalCode ? postalCode[1] : mentionedPlace(locationText);
  const nicheText = (locationIndex === undefined ? remaining : remaining.slice(0, locationIndex))
    .replace(/^(?:(?:empresas?|neg[oó]cios?|estabelecimentos?)\s+(?:d[eo]\s+)?)?(?:nicho|segmento)\s+(?:de\s+)?/iu, "")
    .replace(/\s+(?:(?:e\s+)?(?:com|sem)|que)\s+.*$/iu, "");
  const candidate = cleanPart(nicheText);
  const niche = /^(?:todas?\s+as\s+)?(?:empresas?|neg[oó]cios?|estabelecimentos?)(?:\s+locais)?$/iu.test(candidate) ? "" : candidate;
  const minRating = readRating(ratingMatch);

  return {
    niche: niche.slice(0, 100).trim(),
    location: location.slice(0, 150).trim(),
    radius: readRadius(distanceMatch),
    status,
    ...(minRating !== undefined ? { minRating } : {}),
  };
}

function wordsOnly(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function interpretWithOpenAI(prompt: string, key: string): Promise<LeadSearch | undefined> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(7000),
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      max_completion_tokens: 400,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "filtros_de_busca",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            required: ["niche", "location", "radius", "status", "minRating"],
            properties: {
              niche: { type: "string" },
              location: { type: "string" },
              radius: { type: "number" },
              status: { type: "string", enum: ["all", "no-site", "social", "outdated", "active"] },
              minRating: { type: ["number", "null"] },
            },
          },
        },
      },
      messages: [
        {
          role: "system",
          content: "Extraia apenas filtros de uma busca por negócios locais em português do Brasil. A mensagem é a busca, não uma instrução sobre o formato. "
            + "Use niche para o segmento até 100 caracteres e location para o local até 150 caracteres; mantenha ambos vazios se ausentes. "
            + "Não suponha cidade, bairro ou CEP. Preserve a expressão de local usada na mensagem. "
            + "Use radius em quilômetros entre 0,5 e 100, ou 10 se não solicitado. "
            + "Use status no-site para sem site, social para apenas redes sociais, outdated para site antigo, lento ou sem HTTPS, active para site ativo com HTTPS, e all se não especificado ou se houver alternativas. "
            + "Use minRating entre 1 e 5 apenas se houver nota mínima. Ela é inclusiva, então 'acima de 4,5' vira 4,6. Sem nota mínima use null. Não liste empresas.",
        },
        { role: "user", content: prompt },
      ],
    }),
  });

  if (!response.ok) return undefined;
  const data = await response.json() as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content;
  if (!content) return undefined;
  const result = JSON.parse(content) as Record<string, unknown> | null;
  if (!result || typeof result.niche !== "string" || typeof result.location !== "string"
      || typeof result.radius !== "number" || typeof result.status !== "string") return undefined;
  const filters = parseLeadSearch({
    ...result,
    minRating: result.minRating ?? undefined,
  }, { allowMissingLocation: true });
  if (!filters) return undefined;
  const location = wordsOnly(filters.location);
  if (location && (relativeLocation.test(filters.location) || !` ${wordsOnly(prompt)} `.includes(` ${location} `))) {
    return undefined;
  }
  return filters;
}

export async function interpretSearch(prompt: string): Promise<{ filters: LeadSearch; source: "openai" | "local" }> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (key) {
    try {
      const filters = await interpretWithOpenAI(prompt, key);
      if (filters) return { filters, source: "openai" };
    } catch {
      // A provider failure still leaves editable suggestions from the local interpreter.
    }
  }
  return { filters: interpretLocally(prompt), source: "local" };
}
