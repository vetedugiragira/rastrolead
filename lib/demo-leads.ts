import type { Lead, LeadSearch } from "./types";

type Coordinates = readonly [latitude: number, longitude: number];

type DemoEntry = {
  lead: Omit<Lead, "source" | "stage"> & Pick<Partial<Lead>, "stage">;
  neighborhood: string;
  postalCode: string;
  coordinates: Coordinates;
  keywords: string;
};

const entries: DemoEntry[] = [
  {
    lead: {
      id: "demo-cantina-da-vila",
      name: "Cantina da Vila",
      category: "Restaurante",
      address: "Rua dos Pinheiros, 312 • Pinheiros",
      city: "São Paulo, SP",
      rating: 4.8,
      reviewCount: 186,
      digitalStatus: "no-site",
      hours: ["Terça a sexta: 12h às 22h", "Sábado e domingo: 12h às 23h", "Segunda: fechado"],
      photos: [{ url: "/images/business/rastrolead-restaurante.jpg" }],
      reviews: [{ author: "Marina A.", rating: 5, text: "Adorei as massas e o clima acolhedor. Voltarei com a família." }],
    },
    neighborhood: "Pinheiros",
    postalCode: "05422000",
    coordinates: [-23.5677, -46.6913],
    keywords: "alimentação comida cantina italiana gastronomia pizzaria almoço jantar delivery",
  },
  {
    lead: {
      id: "demo-mercado-vila-verde",
      name: "Mercado Vila Verde",
      category: "Supermercado",
      address: "Rua da Mooca, 1650 • Mooca",
      city: "São Paulo, SP",
      rating: 4.6,
      reviewCount: 324,
      digitalStatus: "no-site",
      hours: ["Segunda a sábado: 8h às 20h", "Domingo: 8h às 14h"],
      photos: [{ url: "/images/business/rastrolead-mercado.jpg" }],
    },
    neighborhood: "Mooca",
    postalCode: "03104001",
    coordinates: [-23.5515, -46.5955],
    keywords: "mercado mercadinho varejo mercearia feira quitanda hortifruti alimentos",
  },
  {
    lead: {
      id: "demo-clinica-bem-estar",
      name: "Clínica Bem Estar",
      category: "Clínica",
      address: "Rua Vergueiro, 2955 • Vila Mariana",
      city: "São Paulo, SP",
      rating: 4.9,
      reviewCount: 98,
      website: "https://www.instagram.com/clinica-bem-estar.example/",
      digitalStatus: "social",
      hours: ["Segunda a sexta: 8h às 19h", "Sábado: 8h às 12h", "Domingo: fechado"],
      photos: [{ url: "/images/business/rastrolead-clinica.jpg" }],
      stage: "sent",
    },
    neighborhood: "Vila Mariana",
    postalCode: "04101000",
    coordinates: [-23.588, -46.635],
    keywords: "saúde médica medicina consultório bem estar estética fisioterapia",
  },
  {
    lead: {
      id: "demo-atelie-aurora",
      name: "Ateliê Aurora",
      category: "Loja de Roupas",
      address: "Rua Harmonia, 543 • Vila Madalena",
      city: "São Paulo, SP",
      rating: 4.7,
      reviewCount: 72,
      website: "https://www.instagram.com/atelie-aurora.example/",
      digitalStatus: "social",
      hours: ["Segunda a sábado: 10h às 18h", "Domingo: fechado"],
      photos: [{ url: "/images/business/rastrolead-loja.jpg" }],
    },
    neighborhood: "Vila Madalena",
    postalCode: "05435001",
    coordinates: [-23.5525, -46.697],
    keywords: "moda loja boutique vestuário roupas varejo acessórios ateliê",
  },
  {
    lead: {
      id: "demo-oficina-ponto-motor",
      name: "Oficina Ponto Motor",
      category: "Oficina Mecânica",
      address: "Rua Antônio de Barros, 986 • Tatuapé",
      city: "São Paulo, SP",
      rating: 4.8,
      reviewCount: 215,
      website: "http://pontomotor.example/",
      digitalStatus: "outdated",
      digitalIssue: "http",
      hours: ["Segunda a sexta: 8h às 18h", "Sábado: 8h às 13h", "Domingo: fechado"],
      photos: [{ url: "/images/business/rastrolead-oficina.jpg" }],
    },
    neighborhood: "Tatuapé",
    postalCode: "03401000",
    coordinates: [-23.54, -46.576],
    keywords: "mecânico mecânica automotiva autopeças carro revisão oficina indústria",
  },
  {
    lead: {
      id: "demo-metalurgica-forja-nobre",
      name: "Forja Nobre Metalúrgica",
      category: "Indústria Metalúrgica",
      address: "Rua do Manifesto, 875 • Ipiranga",
      city: "São Paulo, SP",
      rating: 4.5,
      reviewCount: 47,
      digitalStatus: "no-site",
      hours: ["Segunda a sexta: 7h30 às 17h30", "Sábado e domingo: fechado"],
      photos: [{ url: "/images/business/rastrolead-industria.jpg" }],
      stage: "negotiating",
    },
    neighborhood: "Ipiranga",
    postalCode: "04209000",
    coordinates: [-23.589, -46.609],
    keywords: "indústria fábrica metalurgia metalúrgica b2b fabricação usinagem soldagem siderurgia",
  },
  {
    lead: {
      id: "demo-cafe-ipanema",
      name: "Café Ipanema",
      category: "Cafeteria",
      address: "Rua Voluntários da Pátria, 2670 • Santana",
      city: "São Paulo, SP",
      rating: 4.7,
      reviewCount: 139,
      website: "https://cafeipanema.example/",
      digitalStatus: "outdated",
      digitalIssue: "slow",
      hours: ["Segunda a sábado: 8h às 19h", "Domingo: 9h às 15h"],
    },
    neighborhood: "Santana",
    postalCode: "02402000",
    coordinates: [-23.5038, -46.624],
    keywords: "café padaria alimentação restaurante confeitaria brunch lanchonete",
  },
  {
    lead: {
      id: "demo-studio-essencia",
      name: "Studio Essência",
      category: "Estética e Beleza",
      address: "Rua Itapicuru, 667 • Perdizes",
      city: "São Paulo, SP",
      rating: 4.9,
      reviewCount: 118,
      website: "https://studioessencia.example/",
      digitalStatus: "active",
      hours: ["Terça a sábado: 9h às 19h", "Domingo e segunda: fechado"],
      stage: "closed",
    },
    neighborhood: "Perdizes",
    postalCode: "05006000",
    coordinates: [-23.5359, -46.677],
    keywords: "salão estética beleza maquiagem cabeleireiro cabelo moda boutique",
  },
  {
    lead: {
      id: "demo-restaurante-tempero-do-abc",
      name: "Tempero do ABC",
      category: "Restaurante",
      address: "Rua das Figueiras, 561 • Jardim",
      city: "Santo André, SP",
      rating: 4.6,
      reviewCount: 87,
      digitalStatus: "no-site",
      hours: ["Segunda a sábado: 11h às 15h", "Domingo: fechado"],
    },
    neighborhood: "Jardim",
    postalCode: "09080000",
    coordinates: [-23.6578, -46.539],
    keywords: "alimentação comida almoço brasileiro marmita delivery",
  },
  {
    lead: {
      id: "demo-mercado-bela-vista",
      name: "Mercado Bela Vista",
      category: "Supermercado",
      address: "Rua Cachoeira, 430 • Vila Rio de Janeiro",
      city: "Guarulhos, SP",
      rating: 4.4,
      reviewCount: 163,
      digitalStatus: "no-site",
      hours: ["Segunda a sábado: 8h às 20h", "Domingo: 8h às 14h"],
    },
    neighborhood: "Vila Rio de Janeiro",
    postalCode: "07113000",
    coordinates: [-23.4338, -46.535],
    keywords: "mercado mercadinho varejo mercearia feira quitanda hortifruti",
  },
];

const additionalEntries = [
  ["pet", "Patas do Bairro", "Pet shop", "Vila Mariana", "banho tosa animais ração"],
  ["veterinaria", "Clínica Bicho Bem", "Clínica veterinária", "Pinheiros", "veterinário animais consulta pet"],
  ["academia", "Movimento Academia", "Academia", "Mooca", "musculação fitness treino personal"],
  ["pilates", "Estúdio Eixo", "Estúdio de Pilates", "Perdizes", "pilates alongamento movimento"],
  ["hotel", "Hotel Alameda Paulista", "Hotel", "Bela Vista", "hospedagem pousada turismo"],
  ["imobiliaria", "Chave do Bairro", "Imobiliária", "Vila Madalena", "imóveis corretor locação aluguel"],
  ["contabilidade", "Ponto Contábil", "Escritório de contabilidade", "Tatuapé", "contador consultoria contábil"],
  ["autoescola", "Autoescola Direção", "Autoescola", "Santana", "habilitação cnh direção"],
  ["idiomas", "Escola Ponte de Idiomas", "Escola de idiomas", "Pinheiros", "escola inglês curso espanhol"],
  ["floricultura", "Flores da Rua", "Floricultura", "Vila Mariana", "flores buquê jardim"],
  ["marcenaria", "Ateliê Madeira Viva", "Marcenaria", "Ipiranga", "móveis planejados madeira"],
  ["grafica", "Traço Gráfica", "Gráfica", "Mooca", "impressão comunicação visual papelaria"],
] as const;

for (const [key, name, category, neighborhood, keywords] of additionalEntries) {
  const nearby = entries.find((entry) => entry.neighborhood === neighborhood);
  entries.push({
    lead: { id: `demo-${key}`, name, category, address: neighborhood, city: "São Paulo, SP", digitalStatus: "no-site" },
    neighborhood,
    postalCode: "",
    coordinates: nearby?.coordinates ?? [-23.5505, -46.6333],
    keywords,
  });
}

const saoPauloCenter: Coordinates = [-23.5505, -46.6333];
const locationWords = new Set(["sp", "br", "brasil", "estado", "cidade", "bairro", "de", "do", "da", "em"]);
const nicheWords = new Set(["de", "do", "da", "dos", "das", "e", "locais"]);

function normalized(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
}

function words(text: string, excluded: Set<string>) {
  return normalized(text).split(/[^a-z0-9]+/).filter((word) => word && !excluded.has(word));
}

function distanceKm([fromLat, fromLng]: Coordinates, [toLat, toLng]: Coordinates) {
  const radians = Math.PI / 180;
  const a = Math.sin((toLat - fromLat) * radians / 2) ** 2
    + Math.cos(fromLat * radians) * Math.cos(toLat * radians)
      * Math.sin((toLng - fromLng) * radians / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

function isDemoRegion(location: string) {
  const name = normalized(location).replace(/[^a-z]+/g, " ").trim();
  return /^(?:(?:cidade|estado) de )?(?:sao paulo(?: sp)?|sp)(?: brasil)?$/.test(name);
}

function searchCenter(location: string): Coordinates | undefined {
  if (isDemoRegion(location)) return saoPauloCenter;
  const digits = location.trim().replace(/\D/g, "");
  if (/^(?:cep\s*)?\d{5}-?\d{3}$/i.test(location.trim())) {
    return entries.find((entry) => entry.postalCode === digits)?.coordinates;
  }

  const locationKey = (text: string) => words(text, locationWords).sort().join(" ");
  const wanted = locationKey(location);
  if (!wanted) return undefined;
  const candidates = entries.find((entry) => {
    const areas = [entry.neighborhood, entry.lead.city, `${entry.neighborhood} ${entry.lead.city}`];
    return areas.some((area) => locationKey(area) === wanted);
  });
  return candidates?.coordinates;
}

function leadFromEntry({ lead }: DemoEntry): Lead {
  return { ...lead, stage: lead.stage ?? "found", source: "demo" };
}

export const initialDemoLeads = entries.filter(({ lead }) => lead.city === "São Paulo, SP").map(leadFromEntry);

export function searchDemoLeads(search: LeadSearch): Lead[] {
  const center = searchCenter(search.location);
  if (!center) return [];
  const allNiches = /^tod[oa]s(?: os segmentos| os nichos)?$/i.test(search.niche);
  const niche = allNiches ? [] : words(search.niche, nicheWords).map((term) => term.replace(/s$/, ""));

  return entries.filter((entry) => {
    if (distanceKm(center, entry.coordinates) > search.radius) return false;
    if (search.status !== "all" && entry.lead.digitalStatus !== search.status) return false;
    if (search.minRating !== undefined && (entry.lead.rating ?? 0) < search.minRating) return false;
    const tags = new Set(words(`${entry.lead.name} ${entry.lead.category} ${entry.keywords}`, nicheWords).map((term) => term.replace(/s$/, "")));
    return niche.every((term) => tags.has(term));
  }).map(leadFromEntry);
}
