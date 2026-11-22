import type { DemoSite } from "./types";

type Theme = DemoSite["theme"];

interface SiteTheme {
  primaryColor: string;
  accentColor: string;
  image: string;
  section: string;
  navigation: string;
  cta: string;
  headline: string;
  subheadline: string;
  highlights: DemoSite["highlights"];
}

export const themes: Record<Theme, SiteTheme> = {
  food: {
    primaryColor: "#8A2D1C",
    accentColor: "#F1AD62",
    image: "/images/business/rastrolead-restaurante.jpg",
    section: "Cardápio e destaques",
    navigation: "Cardápio",
    cta: "Consultar cardápio",
    headline: "Seu próximo encontro à mesa",
    subheadline: "Descubra os sabores da casa, veja onde estamos e fale com a nossa equipe.",
    highlights: [
      { title: "Cardápio da casa", description: "Entre em contato para conferir os pratos e as opções disponíveis hoje." },
      { title: "Planeje sua visita", description: "Confira nosso endereço e horário antes de sair de casa." },
      { title: "Pedidos e delivery", description: "Fale com a equipe para consultar disponibilidade e horários de entrega." },
    ],
  },
  retail: {
    primaryColor: "#155C42",
    accentColor: "#D9F29C",
    image: "/images/business/rastrolead-mercado.jpg",
    section: "Ofertas e departamentos",
    navigation: "Departamentos",
    cta: "Consultar ofertas",
    headline: "Suas compras começam perto de casa",
    subheadline: "Veja onde estamos, planeje suas compras e fale com nossa equipe sobre produtos e ofertas.",
    highlights: [
      { title: "Ofertas da semana", description: "Consulte com a equipe as ofertas e condições disponíveis." },
      { title: "Departamentos", description: "Entre em contato para encontrar os produtos da sua lista." },
      { title: "Compre na região", description: "Confira o endereço e os horários para organizar sua próxima visita." },
    ],
  },
  industry: {
    primaryColor: "#132338",
    accentColor: "#78B1DE",
    image: "/images/business/rastrolead-industria.jpg",
    section: "Catálogo e infraestrutura",
    navigation: "Soluções",
    cta: "Solicitar orçamento",
    headline: "Soluções para a sua operação",
    subheadline: "Conheça a empresa e converse com nossa equipe sobre os requisitos do seu próximo projeto.",
    highlights: [
      { title: "Catálogo técnico", description: "Solicite o catálogo e consulte especificações para sua demanda." },
      { title: "Infraestrutura", description: "Converse com a equipe sobre estrutura e capacidade de atendimento." },
      { title: "Qualidade e certificações", description: "Consulte a documentação e os requisitos aplicáveis ao seu projeto." },
    ],
  },
  lifestyle: {
    primaryColor: "#42352F",
    accentColor: "#E6B7A4",
    image: "/images/business/rastrolead-loja.jpg",
    section: "Vitrine e atendimento",
    navigation: "Vitrine",
    cta: "Falar com a equipe",
    headline: "Um espaço para descobrir algo seu",
    subheadline: "Conheça nosso espaço e entre em contato para descobrir os destaques de hoje.",
    highlights: [
      { title: "Nossa vitrine", description: "Entre em contato para conhecer os produtos ou serviços disponíveis." },
      { title: "Converse com a equipe", description: "Tire suas dúvidas e consulte a disponibilidade de atendimento." },
      { title: "Planeje sua visita", description: "Encontre nosso endereço e confira os horários." },
    ],
  },
  general: {
    primaryColor: "#214A54",
    accentColor: "#A5DECA",
    image: "/images/business/rastrolead-oficina.jpg",
    section: "Serviços e atendimento",
    navigation: "Atendimento",
    cta: "Entrar em contato",
    headline: "Atendimento perto de você",
    subheadline: "Conheça a empresa, consulte os horários e fale diretamente com nossa equipe.",
    highlights: [
      { title: "Serviços", description: "Fale com a equipe para conhecer os serviços e consultar disponibilidade." },
      { title: "Contato direto", description: "Tire suas dúvidas nos canais de atendimento da empresa." },
      { title: "Localização", description: "Confira o endereço e encontre a melhor rota para a sua visita." },
    ],
  },
};

export function normalizeBusinessText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function getSiteTheme(category: string): Theme {
  const key = normalizeBusinessText(category);
  if (/industri|metalurg|fabrica|usinagem|fabricac|industrial|manufacturer/.test(key)) return "industry";
  if (/mercado|mercearia|hortifruti|atacad|varejo|loja de alimento|pet shop|floricultur|farmac|materiais de construcao|grocery|supermarket/.test(key)) return "retail";
  if (/restaur|hamburg|pizza|cafe|padaria|sushi|bar\b|lanch|comida|aliment|bakery|food/.test(key)) return "food";
  if (/moda|roupa|estetica|beleza|boutique|loja|salao|clinica|odonto|dentist|medic|fisioterap|academia|pilates|barbearia|veterinari|fashion|clothing|spa|beauty/.test(key)) return "lifestyle";
  return "general";
}

export function getThemeContent(theme: Theme, category: string): SiteTheme {
  const template = themes[theme] || themes.general;
  if (theme !== "lifestyle" || !/clinica|odonto|dentist|consulta|medic|fisioterap/.test(normalizeBusinessText(category))) return template;
  return {
    ...template,
    image: "/images/business/rastrolead-clinica.jpg",
    section: "Atendimento e agendamento",
    navigation: "Atendimento",
    cta: "Consultar horários",
    headline: "Cuide de você, mais perto de casa",
    subheadline: "Conheça nosso espaço e fale com a equipe para consultar os horários e agendar seu atendimento.",
    highlights: [
      { title: "Conheça o espaço", description: "Confira a localização e organize o trajeto para a sua visita." },
      { title: "Agende seu atendimento", description: "Entre em contato para consultar os horários e combinar sua visita." },
      { title: "Tire suas dúvidas", description: "Fale com a equipe para entender o atendimento e saber como se preparar." },
    ],
  };
}

export function safeWebUrl(value: string | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

export function safeImageUrl(value: string | undefined) {
  if (!value) return undefined;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return value;
  return safeWebUrl(value);
}

