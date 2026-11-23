"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe2,
  Instagram,
  Laptop,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  Search,
  Smartphone,
  Sparkles,
  Tag,
  Type,
} from "lucide-react";
import { brazilianPhone, businessWhatsApp } from "../lib/contact";
import {
  approachFormats, approachGoals, approachObjections, approachTones, composeApproach,
  type ApproachFormat, type ApproachGoal, type ApproachObjection, type ApproachTone,
} from "../lib/outreach";
import { safeWebUrl } from "../lib/site-theme";
import { isEstablishmentPhoto, missingPhotoMessage } from "../lib/establishment-photo";
import type { DemoSite, Lead, SiteTheme, Stage } from "../lib/types";
import { BusinessPreview } from "./business-preview";
import styles from "./workflow.module.css";

const columns: { id: Stage; label: string; color: string }[] = [
  { id: "found", label: "Leads encontrados", color: "#8188a0" },
  { id: "generated", label: "Site gerado", color: "#7254e8" },
  { id: "sent", label: "Proposta enviada", color: "#4688ef" },
  { id: "negotiating", label: "Em negociação", color: "#d38722" },
  { id: "closed", label: "Fechado", color: "#1ca969" },
];

type PipelineProps = {
  leads: Lead[];
  onStageChange: (id: string, stage: Stage) => void | Promise<void>;
  onGenerate: (id: string) => void | Promise<void>;
  onOpenSite: (slug: string) => void;
  busyId?: string | null;
};

function searchText(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
}

export function Pipeline({ leads, onStageChange, onGenerate, onOpenSite, busyId }: PipelineProps) {
  const [query, setQuery] = useState("");
  const [draggedLead, setDraggedLead] = useState<string | null>(null);
  const [dragTarget, setDragTarget] = useState<Stage | null>(null);
  const [movingLead, setMovingLead] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const search = searchText(query.trim());
  const visibleLeads = leads.filter((lead) => {
    return [lead.name, lead.category, lead.city].some((value) => searchText(value).includes(search));
  });

  async function moveLead(id: string, stage: Stage) {
    const lead = leads.find((item) => item.id === id);
    if (!lead || lead.stage === stage || movingLead) return;
    setMovingLead(id);
    setFeedback(undefined);

    try {
      await onStageChange(id, stage);
      setFeedback({ text: `${lead.name} movido para ${columns.find((item) => item.id === stage)?.label}.` });
    } catch {
      setFeedback({ text: "Não foi possível mover o lead. Tente novamente.", error: true });
    } finally {
      setMovingLead(null);
    }
  }

  return (
    <div className={styles.workflow}>
      <header className={styles.screenHeader}>
        <div>
          <div className={styles.headingLine}>
            <h1>Pipeline de vendas</h1>
            <span className={styles.countBadge}>{leads.length} {leads.length === 1 ? "lead" : "leads"}</span>
          </div>
          <p>Acompanhe cada oportunidade, da primeira busca ao fechamento.</p>
        </div>
      </header>
      <div className={styles.boardTools}>
        <label className={styles.searchBox}>
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar no pipeline"
            placeholder="Buscar no pipeline"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <span className={styles.matches}>
          {visibleLeads.length} {visibleLeads.length === 1 ? "oportunidade" : "oportunidades"}
        </span>
      </div>
      {feedback && (
        <p className={`${styles.boardFeedback} ${feedback.error ? styles.feedbackError : ""}`} role="status">
          {feedback.text}
        </p>
      )}
      <div className={styles.board}>
        {columns.map((column) => {
          const stageLeads = visibleLeads.filter((lead) => lead.stage === column.id);
          return (
            <section
              aria-label={column.label}
              key={column.id}
              className={`${styles.column} ${dragTarget === column.id ? styles.columnOver : ""}`}
              onDragOver={(event) => {
                if (!draggedLead) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                setDragTarget(column.id);
              }}
              onDragLeave={(event) => {
                const nextTarget = event.relatedTarget;
                if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) setDragTarget(null);
              }}
              onDrop={(event) => {
                if (!draggedLead) return;
                event.preventDefault();
                setDragTarget(null);
                setDraggedLead(null);
                void moveLead(draggedLead, column.id);
              }}
            >
              <header className={styles.columnHeader}>
                <div className={styles.columnLabel}>
                  <span className={styles.stageDot} style={{ "--stage-color": column.color } as CSSProperties} />
                  <h2>{column.label}</h2>
                </div>
                <span className={styles.columnCount}>{stageLeads.length}</span>
              </header>
              <div className={styles.columnBody}>
                {stageLeads.map((lead) => {
                  const whatsapp = businessWhatsApp(lead);
                  return <article
                    key={lead.id}
                    className={styles.leadCard}
                    draggable={!movingLead && busyId !== lead.id}
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", lead.id);
                      setDraggedLead(lead.id);
                    }}
                    onDragEnd={() => {
                      setDraggedLead(null);
                      setDragTarget(null);
                    }}
                  >
                    <div className={styles.cardType}>
                      <Tag size={12} aria-hidden="true" /> <span>{lead.category}</span>
                    </div>
                    <h3 className={styles.cardTitle}>{lead.name}</h3>
                    {whatsapp && <a className={styles.textButton} href={whatsapp.href} target="_blank" rel="noopener noreferrer">
                      <MessageCircle size={14} aria-hidden="true" /> {whatsapp.confirmed ? "Abrir WhatsApp" : "Tentar WhatsApp (a confirmar)"}
                    </a>}
                    {lead.address && (
                      <div className={styles.cardMeta}>
                        <MapPin size={12} aria-hidden="true" /> <span>{lead.address}</span>
                      </div>
                    )}
                    <div className={styles.cardActions}>
                      {lead.siteSlug ? (
                        <button type="button" className={styles.textButton} onClick={() => onOpenSite(lead.siteSlug!)}>
                          <Globe2 size={13} aria-hidden="true" /> Abrir editor
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={styles.textButton}
                          disabled={busyId === lead.id}
                          onClick={() => void onGenerate(lead.id)}
                        >
                          <Sparkles size={13} aria-hidden="true" />
                          {busyId === lead.id ? "Gerando…" : "Gerar site"}
                        </button>
                      )}
                      <select
                        aria-label={`Etapa de ${lead.name}`}
                        title="Mover para outra etapa"
                        value={lead.stage}
                        disabled={Boolean(movingLead) || busyId === lead.id}
                        onChange={(event) => void moveLead(lead.id, event.target.value as Stage)}
                      >
                        {columns.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                      </select>
                    </div>
                  </article>;
                })}
                {stageLeads.length === 0 && <p className={styles.emptyColumn}>Nenhum lead nesta etapa</p>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

const editorTabs = [
  { id: "copy", label: "Conteúdo", Icon: Type },
  { id: "style", label: "Visual", Icon: Palette },
  { id: "outreach", label: "Abordagem", Icon: MessageCircle },
] as const;

const editorDevices = [
  { id: "desktop", label: "Desktop", Icon: Laptop },
  { id: "mobile", label: "Mobile", Icon: Smartphone },
] as const;

const desktopPreviewWidth = 1024;

const themeLabels: Record<SiteTheme, string> = {
  food: "Alimentação",
  retail: "Varejo",
  industry: "Indústria",
  lifestyle: "Loja e estética",
  general: "Negócio local",
};

type SiteEditorProps = {
  site: DemoSite;
  onSiteChange: (site: DemoSite) => void;
  onBack: () => void;
  onMarkSent?: (id: string) => Promise<void>;
};

export function SiteEditor({ site, onSiteChange, onBack, onMarkSent }: SiteEditorProps) {
  const [draft, setDraft] = useState(site);
  const [tab, setTab] = useState<(typeof editorTabs)[number]["id"]>(isEstablishmentPhoto(site) ? "copy" : "style");
  const [mode, setMode] = useState<(typeof editorDevices)[number]["id"]>("desktop");
  const [origin, setOrigin] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [markingSent, setMarkingSent] = useState(false);
  const [markedSent, setMarkedSent] = useState<string>();
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const [canvasWidth, setCanvasWidth] = useState(0);
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOrigin(window.location.origin), []);
  useEffect(() => {
    setDraft(site);
    setFeedback(undefined);
  }, [site.slug]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => setCanvasWidth(entry.contentRect.width));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const previewPath = `/preview/${encodeURIComponent(draft.slug)}`;
  const previewUrl = `${origin}${previewPath}`;
  const changed = JSON.stringify(editableSite(draft)) !== JSON.stringify(editableSite(site));
  const proposalSent = markedSent === site.slug || ["sent", "negotiating", "closed"].includes(site.lead.stage);

  function update<Key extends keyof DemoSite>(key: Key, value: DemoSite[Key]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    if (feedback) setFeedback(undefined);
  }

  function updateHighlight(index: number, field: "title" | "description", value: string) {
    update("highlights", draft.highlights.map((highlight, current) =>
      current === index ? { ...highlight, [field]: value } : highlight,
    ));
  }

  async function uploadPhoto(file: File) {
    if (uploading) return;
    if (file.size > 4 * 1024 * 1024) {
      setFeedback({ text: "A foto pode ter até 4 MB.", error: true });
      return;
    }
    setUploading(true);
    setFeedback(undefined);
    try {
      const form = new FormData();
      form.append("photo", file);
      const response = await fetch(`/api/sites/${encodeURIComponent(draft.slug)}/photo`, { method: "POST", body: form });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error ?? "Não foi possível enviar a foto.");
      update("heroImage", result.url);
      setFeedback({ text: "Foto adicionada. Salve a prévia para manter a alteração." });
    } catch (error) {
      setFeedback({ text: error instanceof Error ? error.message : "Não foi possível enviar a foto.", error: true });
    } finally {
      setUploading(false);
    }
  }

  async function persist(publish = false) {
    if (saving || uploading) return;
    if (
      !draft.headline.trim() || !draft.subheadline.trim() || !draft.about.trim() ||
      !draft.cta.trim() || draft.highlights.some((highlight) => !highlight.title.trim() || !highlight.description.trim())
    ) {
      setTab("copy");
      setFeedback({ text: "Preencha todos os textos antes de salvar.", error: true });
      return;
    }
    if ((publish || draft.published) && !isEstablishmentPhoto(draft)) {
      setTab("style");
      setFeedback({ text: missingPhotoMessage, error: true });
      return;
    }

    setSaving(true);
    setFeedback(undefined);
    try {
      const response = await fetch(`/api/sites/${encodeURIComponent(draft.slug)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...editableSite(draft), published: publish || draft.published }),
      });
      const result = await response.json() as { site?: DemoSite; error?: string };
      if (!response.ok || !result.site) throw new Error(result.error ?? "Não foi possível salvar a prévia.");
      setDraft(result.site);
      onSiteChange(result.site);
      if (publish) setTab("outreach");
      setFeedback({ text: publish ? "Prévia publicada. O link já pode ser compartilhado." : "Alterações salvas." });
    } catch (error) {
      setFeedback({
        text: error instanceof Error ? error.message : "Não foi possível salvar a prévia.",
        error: true,
      });
    } finally {
      setSaving(false);
    }
  }

  async function copy(text: string, success: string) {
    try {
      await copyToClipboard(text);
      setFeedback({ text: success });
    } catch {
      setFeedback({ text: "Não foi possível copiar. Selecione o texto e copie manualmente.", error: true });
    }
  }

  async function markSent() {
    if (!onMarkSent || markingSent || proposalSent) return;
    setMarkingSent(true);
    try {
      await onMarkSent(site.leadId);
      setMarkedSent(site.slug);
      setFeedback({ text: "O lead foi movido para Proposta enviada." });
    } catch {
      setFeedback({ text: "Não foi possível registrar o envio. Tente novamente.", error: true });
    } finally {
      setMarkingSent(false);
    }
  }

  return (
    <div className={styles.workflow}>
      <button type="button" className={`${styles.textButton} ${styles.backButton}`} onClick={onBack}>
        <ArrowLeft size={15} aria-hidden="true" /> Voltar
      </button>
      <header className={styles.screenHeader}>
        <div>
          <div className={styles.headingLine}>
            <h1>{draft.lead.name}</h1>
            <span className={styles.generatedStatus}>
              {draft.published ? <CheckCircle2 size={12} aria-hidden="true" /> : <Sparkles size={12} aria-hidden="true" />}
              {draft.published ? "Publicado" : "Rascunho"}
            </span>
          </div>
          <p>Personalize a demonstração e prepare a mensagem de abordagem.</p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={saving || uploading || !changed}
            onClick={() => void persist()}
          >
            <Check size={15} aria-hidden="true" /> {saving ? "Salvando…" : "Salvar alterações"}
          </button>
          {draft.published ? (
            <>
              <button type="button" className={styles.secondaryButton} onClick={() => void copy(previewUrl, "Link da prévia copiado.")}>
                <Link2 size={15} aria-hidden="true" /> Copiar link
              </button>
              <a href={previewPath} target="_blank" rel="noreferrer" className={styles.primaryButton}>
                Abrir prévia <ExternalLink size={14} aria-hidden="true" />
              </a>
            </>
          ) : (
            <button type="button" className={styles.primaryButton} disabled={saving || uploading} onClick={() => void persist(true)}>
              <Globe2 size={15} aria-hidden="true" /> {saving ? "Salvando…" : "Publicar prévia"}
            </button>
          )}
        </div>
      </header>
      <div className={styles.editorLayout}>
        <section className={styles.editorPanel} aria-label="Ajustes do site">
          <div className={styles.editorTabs} role="group" aria-label="Ajustes">
            {editorTabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                className={`${styles.editorTab} ${tab === id ? styles.tabActive : ""}`}
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
              >
                <Icon size={14} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          {feedback && (
            <p className={`${styles.editorFeedback} ${feedback.error ? styles.feedbackError : ""}`} role="status">{feedback.text}</p>
          )}
          <fieldset className={styles.editorFields} disabled={saving || uploading}>
            {tab === "copy" && (
              <>
                <label className={styles.field}>Título principal
                  <input value={draft.headline} onChange={(event) => update("headline", event.target.value)} maxLength={100} />
                </label>
                <label className={styles.field}>Subtítulo
                  <textarea value={draft.subheadline} onChange={(event) => update("subheadline", event.target.value)} maxLength={250} />
                </label>
                <label className={styles.field}>Sobre a empresa
                  <textarea value={draft.about} onChange={(event) => update("about", event.target.value)} maxLength={1200} rows={4} />
                </label>
                <label className={styles.field}>Texto do botão principal
                  <input value={draft.cta} onChange={(event) => update("cta", event.target.value)} maxLength={45} />
                </label>
                <fieldset className={styles.featureFields}>
                  <legend>Diferenciais</legend>
                  {draft.highlights.map((highlight, index) => (
                    <div className={styles.featureEditor} key={index}>
                      <label className={styles.field}>{`Título ${index + 1}`}
                        <input value={highlight.title} onChange={(event) => updateHighlight(index, "title", event.target.value)} maxLength={65} />
                      </label>
                      <label className={styles.field}>{`Descrição ${index + 1}`}
                        <textarea value={highlight.description} onChange={(event) => updateHighlight(index, "description", event.target.value)} maxLength={240} />
                      </label>
                    </div>
                  ))}
                </fieldset>
              </>
            )}
            {tab === "style" && (
              <>
                <p className={styles.editorIntro}>
                  {isEstablishmentPhoto(draft) ? "Foto do estabelecimento selecionada." :
                    "Envie uma foto real da fachada ou do interior para publicar a prévia."}
                </p>
                <label className={styles.field}>Foto da fachada ou do interior
                  <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) void uploadPhoto(file);
                    }} />
                </label>
                <p className={styles.editorIntro}>JPG, PNG ou WebP de até 4 MB.</p>
                {uploading && <p role="status">Enviando foto…</p>}
                {!!draft.lead.photos?.length && (
                  <label className={styles.field}>Fotos da empresa
                    <select
                      value={draft.lead.photos.some((photo) => photo.url === draft.heroImage) ? draft.heroImage : ""}
                      onChange={(event) => update("heroImage", event.target.value)}
                    >
                      <option value="" disabled>Selecione uma foto</option>
                      {draft.lead.photos.map((photo, index) => <option key={photo.url} value={photo.url}>Foto {index + 1}</option>)}
                    </select>
                  </label>
                )}
                <p className={styles.editorIntro}>Tema selecionado <strong>{themeLabels[draft.theme]}</strong></p>
                <div className={styles.colorOptions}>
                  <label className={styles.field}>Cor principal
                    <input type="color" value={draft.primaryColor} onChange={(event) => update("primaryColor", event.target.value)} />
                  </label>
                  <label className={styles.field}>Cor de destaque
                    <input type="color" value={draft.accentColor} onChange={(event) => update("accentColor", event.target.value)} />
                  </label>
                </div>
              </>
            )}
            {tab === "outreach" && (
              <>
                <Outreach site={draft} previewUrl={previewUrl} onCopy={(message) => void copy(message, "Mensagem copiada.")} />
                {draft.published && onMarkSent && !proposalSent && (
                  <button className={styles.secondaryButton} type="button" disabled={markingSent} onClick={() => void markSent()}>
                    <Check size={14} aria-hidden="true" /> {markingSent ? "Registrando…" : "Marcar proposta como enviada"}
                  </button>
                )}
                {draft.published && proposalSent && <span className={styles.submittedStatus}>Proposta já registrada no pipeline</span>}
              </>
            )}
          </fieldset>
        </section>
        <section className={styles.previewPanel} aria-label="Prévia em tempo real">
          <div className={styles.previewTools}>
            <div className={styles.previewAddress}>
              <Globe2 size={14} aria-hidden="true" />
              <span>{previewPath}</span>
            </div>
            <div className={styles.deviceOptions} role="group" aria-label="Formato da visualização">
              {editorDevices.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.deviceButton} ${mode === id ? styles.deviceActive : ""}`}
                  aria-pressed={mode === id}
                  onClick={() => setMode(id)}
                >
                  <Icon size={14} aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.previewCanvas} ref={canvasRef}>
            <div className={`${styles.previewViewport} ${mode === "mobile" ? styles.previewMobile : ""}`}>
              <div
                style={mode === "desktop" && canvasWidth ? {
                  width: Math.max(desktopPreviewWidth, canvasWidth),
                  zoom: Math.min(1, canvasWidth / desktopPreviewWidth),
                } : undefined}
                onClick={(event) => {
                  if (!(event.target instanceof Element)) return;
                  const anchor = event.target.closest('a[href^="#"]');
                  const targetId = anchor?.getAttribute("href")?.slice(1);
                  const target = targetId && document.getElementById(targetId);
                  if (target && event.currentTarget.contains(target)) {
                    event.preventDefault();
                    target.scrollIntoView({ block: "start" });
                  }
                }}
              >
                <BusinessPreview site={draft} mode={mode} embedded />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function editableSite(site: DemoSite) {
  const { primaryColor, accentColor, heroImage, headline, subheadline, about, highlights, cta } = site;
  return { primaryColor, accentColor, heroImage: isEstablishmentPhoto(site) ? heroImage : "", headline, subheadline, about, highlights, cta };
}

function Outreach({ site, previewUrl, onCopy }: { site: DemoSite; previewUrl: string; onCopy: (message: string) => void }) {
  const name = site.lead.name;
  const demo = site.lead.source === "demo";
  const whatsapp = `Olá, equipe da ${name}! Criei uma prévia de site para apresentar o negócio e facilitar o contato de clientes pelo celular.\n\n${previewUrl}\n\nSe gostarem da ideia, posso explicar como colocar o site no ar.`;
  const instagram = `Oi, time da ${name}! Preparei uma demonstração de site com a identidade de vocês. Vale uma olhada: ${previewUrl}\n\nSe fizer sentido, podemos conversar por aqui. O que acharam?`;
  const emailSubject = `Uma prévia de site para ${name}`;
  const email = `Olá, equipe da ${name},\n\nPreparei uma demonstração de como a empresa pode apresentar seus serviços e receber novos contatos em um site próprio.\n\nVeja a prévia: ${previewUrl}\n\nSe fizer sentido para vocês, posso apresentar as opções para personalizar e publicar o site em uma breve conversa.\n\nObrigado!`;
  const contact = businessWhatsApp(site.lead, whatsapp);
  const instagramUrl = demo ? undefined : instagramProfile(site.lead.website);
  const cards = [
    { name: "WhatsApp", Icon: MessageCircle, message: whatsapp, label: contact?.confirmed ? "Abrir WhatsApp" : "Tentar WhatsApp (a confirmar)", href: contact?.href },
    { name: "Instagram", Icon: Instagram, message: instagram, label: "Abrir Instagram", href: instagramUrl },
    { name: "E-mail", Icon: Mail, message: email, label: "Abrir e-mail", href: `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(email)}` },
  ];

  return (
    <>
      {!site.published && <p className={styles.editorIntro}>Publique a prévia para usar o link nas mensagens.</p>}
      {site.published && !demo && !contact && <p className={styles.editorIntro}>Cadastre o WhatsApp confirmado na tela Descobrir leads para abrir a conversa por aqui.</p>}
      {cards.map(({ name: channel, Icon, message, href, label }) => (
        <article className={styles.messageCard} key={channel}>
          <h2 className={styles.messageHeader}><Icon size={15} aria-hidden="true" /> {channel}</h2>
          <textarea
            className={styles.messageBody}
            aria-label={`Mensagem para ${channel}`}
            readOnly
            value={message}
          />
          <div className={styles.messageFooter}>
            {site.published && (
              <>
                <button type="button" className={styles.textButton} onClick={() => onCopy(message)}>
                  <Copy size={12} aria-hidden="true" /> Copiar mensagem
                </button>
                {href && (
                  <a className={styles.textButton} href={href} target={channel === "E-mail" ? undefined : "_blank"} rel="noreferrer">
                    {label} <ExternalLink size={11} aria-hidden="true" />
                  </a>
                )}
              </>
            )}
          </div>
        </article>
      ))}
    </>
  );
}

function instagramProfile(website?: string) {
  if (website) {
    try {
      const url = new URL(website);
      const hostname = url.hostname.toLowerCase();
      if (url.protocol === "https:" && (hostname === "instagram.com" || hostname.endsWith(".instagram.com"))) {
        return url.href;
      }
    } catch {
      return "https://www.instagram.com/direct/inbox/";
    }
  }
  return "https://www.instagram.com/direct/inbox/";
}

export function Messages({ leads, onDiscover }: { leads: Lead[]; onDiscover: () => void }) {
  const [leadId, setLeadId] = useState("");
  const [niche, setNiche] = useState("");
  const [format, setFormat] = useState<ApproachFormat>("whatsapp");
  const [goal, setGoal] = useState<ApproachGoal>("reply");
  const [objection, setObjection] = useState<ApproachObjection>("price");
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState("");
  const [recipient, setRecipient] = useState("");
  const [notice, setNotice] = useState("");
  const lead = leads.find(({ id }) => id === leadId);
  const text = message.trim();
  const email = recipient.trim();
  const validRecipient = !email || /^[^\s@,;]+@[^\s@,;]+$/.test(email);
  const contact = lead && businessWhatsApp(lead, text);
  const phone = lead && (brazilianPhone(lead.phone) ?? brazilianPhone(lead.whatsapp));
  const companies = [...leads].sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));

  function clearDraft() {
    setMessage("");
    setSubject("");
    setNotice("");
  }

  function generateMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const offer = String(fields.get("offer") ?? "").trim();
    const benefit = String(fields.get("benefit") ?? "").trim();
    const objectionDetails = String(fields.get("objectionDetails") ?? "").trim();
    const preview = String(fields.get("preview") ?? "").trim();
    const url = preview ? safeWebUrl(preview) : undefined;
    if (!offer || !benefit || !niche.trim() || (format === "objection" && objection === "other" && !objectionDetails)) {
      setNotice("Preencha os campos obrigatórios para gerar a abordagem.");
      return;
    }
    if (preview && (!url || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(new URL(url).hostname))) {
      setNotice("Use uma URL pública acessível pela empresa.");
      return;
    }

    const generated = composeApproach({
      company: lead?.name, offer, benefit, niche: niche.trim(),
      tone: fields.get("tone") as ApproachTone, format, goal, objection, objectionDetails, preview: url,
    });
    setMessage(generated.body);
    setSubject(generated.subject);
    setNotice("Abordagem gerada. Você pode editar o texto.");
  }

  async function copy() {
    try {
      await copyToClipboard(format === "email" && subject.trim() ? `Assunto: ${subject.trim()}\n\n${text}` : text);
      setNotice("Abordagem copiada.");
    } catch {
      setNotice("Selecione o texto para copiar manualmente.");
    }
  }

  return (
    <div className={styles.workflow}>
      <header className={styles.screenHeader}>
        <div><h1>Gerador de abordagem</h1><p>Descreva o que você vende e personalize como inicia ou retoma a conversa.</p></div>
      </header>
      <div className={styles.messageComposer}>
        <form className={styles.messageCard} onSubmit={generateMessage}>
          {companies.length > 0 ? (
            <label className={styles.field}>Empresa (opcional)
              <select value={leadId} onChange={(event) => {
                const id = event.target.value;
                setLeadId(id);
                if (id) setNiche(companies.find((company) => company.id === id)?.category ?? "");
                setRecipient("");
                clearDraft();
              }}>
                <option value="">Gerar sem escolher um lead</option>
                {companies.map((company) => <option key={company.id} value={company.id}>{company.name} — {company.city}</option>)}
              </select>
            </label>
          ) : <button type="button" className={styles.textButton} onClick={onDiscover}>Escolher um lead em Descobrir leads</button>}
          <label className={styles.field}>O que você vende?
            <input name="offer" required maxLength={150} placeholder="Criação de sites para empresas locais" />
          </label>
          <label className={styles.field}>Qual é o benefício principal?
            <input name="benefit" required maxLength={180} placeholder="receber mais pedidos de orçamento" />
          </label>
          <label className={styles.field}>Qual é o nicho?
            <input required value={niche} onChange={(event) => setNiche(event.target.value)} maxLength={100} placeholder="Restaurantes, clínicas, lojas…" />
          </label>
          <div className={styles.approachChoices}>
            <label className={styles.field}>Tom da mensagem
              <select name="tone" defaultValue="consultative">
                {approachTones.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label className={styles.field}>Objetivo da mensagem
              <select value={goal} onChange={(event) => setGoal(event.target.value as ApproachGoal)}>
                {approachGoals.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
          </div>
          <label className={styles.field}>Formato
            <select value={format} onChange={(event) => {
              setFormat(event.target.value as ApproachFormat);
              clearDraft();
            }}>
              {approachFormats.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {format === "objection" && (
            <>
              <label className={styles.field}>Qual foi a objeção?
                <select value={objection} onChange={(event) => setObjection(event.target.value as ApproachObjection)}>
                  {approachObjections.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              {objection === "other" && <label className={styles.field}>Descreva a objeção
                <input name="objectionDetails" required maxLength={180} />
              </label>}
            </>
          )}
          {format === "email" && <label className={styles.field}>E-mail da empresa (opcional)
            <input type="email" maxLength={150} value={recipient} onChange={(event) => setRecipient(event.target.value)} />
          </label>}
          {goal === "preview" && <label className={styles.field}>Link público da prévia (opcional)
            <input name="preview" type="url" placeholder="https://..." maxLength={500} key={leadId} />
          </label>}
          <button className={styles.primaryButton} type="submit"><Sparkles size={15} aria-hidden="true" /> Gerar abordagem</button>
        </form>

        <section className={styles.messageCard} aria-label="Editor da abordagem">
          {format === "email" && <label className={styles.field}>Assunto
            <input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={200} />
          </label>}
          <label className={styles.field}>{format === "call" ? "Seu roteiro" : "Sua mensagem"}
            <textarea className={styles.messageBody} rows={10} maxLength={2500} value={message}
              onChange={(event) => { setMessage(event.target.value); setNotice(""); }} />
          </label>
          {lead && contact && format !== "email" && format !== "call" && <p className={styles.editorIntro}>
            {contact.confirmed ? "WhatsApp confirmado." : `Número do Google Places ${lead.phone}. WhatsApp a confirmar.`}
          </p>}
          <div className={styles.messageFooter}>
            <button className={styles.secondaryButton} type="button" disabled={!text} onClick={() => void copy()}>
              <Copy size={14} aria-hidden="true" /> Copiar abordagem
            </button>
            {text && format === "email" && validRecipient && <a className={styles.primaryButton} href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(text)}`}>
              <Mail size={15} aria-hidden="true" /> Abrir e-mail
            </a>}
            {text && format === "call" && phone && <a className={styles.primaryButton} href={`tel:+${phone}`}>
              <Phone size={15} aria-hidden="true" /> Ligar para a empresa
            </a>}
            {text && format !== "email" && format !== "call" && contact && <a className={styles.primaryButton} href={contact.href} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={15} aria-hidden="true" /> {contact.confirmed ? "Abrir WhatsApp" : "Tentar WhatsApp"}
            </a>}
          </div>
          {notice && <p className={styles.editorIntro} role="status">{notice}</p>}
        </section>
      </div>
    </div>
  );
}

export async function copyToClipboard(value: string) {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Try the selection-based copy method when clipboard access is denied.
    }
  }

  const field = document.createElement("textarea");
  field.value = value;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();

  try {
    if (!document.execCommand("copy")) throw new Error("Falha ao copiar");
  } finally {
    field.remove();
  }
}

type SitesOverviewProps = {
  sites: DemoSite[];
  onOpenSite: (slug: string) => void;
  onDiscover: () => void;
};

const siteDate = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  timeZone: "America/Sao_Paulo",
});

export function SitesOverview({ sites, onOpenSite, onDiscover }: SitesOverviewProps) {
  const ordered = [...sites].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

  return (
    <div className={styles.workflow}>
      <header className={styles.screenHeader}>
        <div>
          <div className={styles.headingLine}>
            <h1>Sites de demonstração</h1>
            <span className={styles.countBadge}>{sites.length} {sites.length === 1 ? "prévia" : "prévias"}</span>
          </div>
          <p>Gerencie suas demonstrações, edite o conteúdo e compartilhe os links publicados.</p>
        </div>
        <button type="button" className={styles.primaryButton} onClick={onDiscover}>
          <Search size={15} aria-hidden="true" /> Encontrar leads
        </button>
      </header>
      {ordered.length ? (
        <div className={styles.sitesGrid}>
          {ordered.map((site) => {
            const edited = new Date(site.updatedAt);
            return (
              <article className={styles.siteCard} key={site.slug}>
                <div className={styles.siteCardHeader}>
                  <span className={styles.siteCardIcon} aria-hidden="true"><Globe2 size={18} /></span>
                  <span className={styles.statusBadge}>
                    {site.published ? "Publicado" : "Rascunho"}
                  </span>
                </div>
                <h2>{site.lead.name}</h2>
                <p>{site.lead.category}{!Number.isNaN(edited.getTime()) ? ` · Editado em ${siteDate.format(edited)}` : ""}</p>
                {site.activationRequestedAt && (
                  <span className={`${styles.statusBadge} ${styles.activationBadge}`}>
                    <CheckCircle2 size={12} aria-hidden="true" /> Ativação solicitada
                  </span>
                )}
                <footer className={styles.siteCardActions}>
                  <button type="button" className={styles.textButton} onClick={() => onOpenSite(site.slug)}>
                    Abrir editor <ArrowRight size={13} aria-hidden="true" />
                  </button>
                  {site.published && (
                    <a
                      className={styles.textButton}
                      href={`/preview/${encodeURIComponent(site.slug)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Abrir prévia <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  )}
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <div className={styles.noSelection}>
          <Globe2 size={30} aria-hidden="true" />
          <h2>Nenhuma prévia criada</h2>
          <p>Escolha um lead e gere o primeiro site de demonstração.</p>
          <button className={styles.secondaryButton} type="button" onClick={onDiscover}>Encontrar leads</button>
        </div>
      )}
    </div>
  );
}
