export const approachFormats = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "email", label: "E-mail" },
  { id: "follow-up", label: "Follow-up" },
  { id: "call", label: "Roteiro de ligação" },
  { id: "objection", label: "Resposta a uma objeção" },
] as const;

export const approachTones = [
  { id: "consultative", label: "Consultivo" },
  { id: "friendly", label: "Amigável" },
  { id: "direct", label: "Direto" },
  { id: "formal", label: "Formal" },
] as const;

export const approachGoals = [
  { id: "reply", label: "Obter uma resposta" },
  { id: "meeting", label: "Marcar uma conversa" },
  { id: "preview", label: "Apresentar uma prévia" },
  { id: "proposal", label: "Oferecer uma proposta" },
] as const;

export const approachObjections = [
  { id: "price", label: "Está caro" },
  { id: "has-site", label: "Já tenho um site" },
  { id: "time", label: "Agora não tenho tempo" },
  { id: "other", label: "Outra objeção" },
] as const;

type Choice<T extends readonly { id: string }[]> = T[number]["id"];
export type ApproachFormat = Choice<typeof approachFormats>;
export type ApproachTone = Choice<typeof approachTones>;
export type ApproachGoal = Choice<typeof approachGoals>;
export type ApproachObjection = Choice<typeof approachObjections>;

type ApproachInput = {
  company?: string;
  offer: string;
  benefit: string;
  niche: string;
  tone: ApproachTone;
  goal: ApproachGoal;
  format: ApproachFormat;
  objection: ApproachObjection;
  objectionDetails?: string;
  preview?: string;
};

const nextSteps: Record<ApproachGoal, Record<ApproachTone, string>> = {
  reply: {
    consultative: "Esse é um ponto que vocês querem melhorar hoje?",
    friendly: "Faz sentido para vocês? Me contem o que acham.",
    direct: "Isso faz sentido para a empresa hoje?",
    formal: "Esse tema é uma prioridade para a empresa neste momento?",
  },
  meeting: {
    consultative: "Podemos conversar por alguns minutos para entender se faz sentido para vocês?",
    friendly: "Que tal uma conversa rápida? Qual horário funciona para vocês?",
    direct: "Podemos marcar uma conversa de 10 minutos?",
    formal: "Qual seria a disponibilidade da equipe para uma breve conversa?",
  },
  preview: {
    consultative: "Posso compartilhar uma prévia para vocês avaliarem a ideia?",
    friendly: "Querem ver uma prévia para imaginar como ficaria?",
    direct: "Posso enviar uma prévia?",
    formal: "Posso encaminhar uma prévia para a avaliação da equipe?",
  },
  proposal: {
    consultative: "Posso enviar uma proposta com o escopo e o investimento para vocês avaliarem?",
    friendly: "Querem que eu mande uma proposta com as opções?",
    direct: "Posso enviar uma proposta com escopo e valores?",
    formal: "Posso encaminhar uma proposta comercial para avaliação?",
  },
};

const objectionReplies: Record<ApproachObjection, string> = {
  price: "Entendo que o investimento precisa caber no orçamento. Podemos começar pelo que é prioritário e definir o escopo a partir daí.",
  "has-site": "Faz sentido aproveitar o site que vocês já têm. Podemos olhar o que funciona bem e avaliar se existe alguma melhoria que valha a pena.",
  time: "Entendo que a agenda está apertada. Posso resumir a ideia por escrito para vocês avaliarem quando for conveniente.",
  other: "Entendo a preocupação. O que precisaria ficar mais claro para vocês avaliarem essa opção?",
};

function sentence(text: string) {
  return text.replace(/[.!?;]+$/, "") + ".";
}

export function composeApproach(input: ApproachInput): { subject: string; body: string } {
  const { company, offer, benefit, niche, tone, goal, format, objection, objectionDetails, preview } = input;
  const team = company ? `, equipe de ${company}` : "";
  const greeting = tone === "friendly" ? `Oi${company ? `, pessoal de ${company}` : ""}! Tudo bem?`
    : tone === "formal" ? `Olá${team}. Espero que estejam bem.` : `Olá${team}!`;

  const context = tone === "formal" ? sentence(`Gostaria de apresentar minha oferta de ${offer} para empresas do segmento de ${niche}`)
    : tone === "consultative" ? sentence(`Trabalho com ${offer} para negócios do segmento de ${niche}`)
    : sentence(`Ofereço ${offer} para negócios do segmento de ${niche}`);
  const value = sentence(`O principal benefício é ${benefit}`);
  const cta = goal === "preview" && preview
    ? `A prévia está disponível em ${preview}\n\nO que vocês acham da ideia?`
    : nextSteps[goal][tone];

  if (format === "call") {
    return {
      subject: "",
      body: [
        `Abertura\n${greeting} Posso falar com quem cuida das decisões comerciais? É um bom momento para conversar?`,
        `Sua oferta\n${context} ${value}`,
        "Pergunta de descoberta\nComo vocês lidam com isso hoje? O que gostariam de melhorar?",
        `Próximo passo\n${cta}`,
      ].join("\n\n"),
    };
  }

  const intro = format === "follow-up" ? "Estou retomando nossa conversa para saber se ainda faz sentido avaliar essa ideia."
    : format === "objection" ? objectionReplies[objection] : "";
  const concern = format === "objection" && objection === "other" && objectionDetails
    ? `Sobre o ponto que vocês trouxeram — ${objectionDetails.replace(/[.!?]+$/, "")} —, podemos conversar sobre o que faria sentido para a empresa.`
    : "";
  const subject = format === "email" ? `Uma ideia para ${company || `negócios do segmento de ${niche}`}` : "";
  const paragraphs = [greeting, concern || intro, `${context} ${value}`, cta];
  if (format === "email") paragraphs.push("Obrigado pelo tempo.");
  return { subject, body: paragraphs.filter(Boolean).join("\n\n") };
}
