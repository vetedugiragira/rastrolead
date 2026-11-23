"use client";

import Image from "next/image";
import {
  Building2, ChevronDown, ChevronRight, CircleHelp, Columns3, Globe2, Grid2X2,
  Leaf, List, FileText, LoaderCircle, LogOut, MapPin, Menu, MessageCircle, Phone, Radar, Search, Settings2,
  Gauge, ShoppingBag, ShoppingBasket, SlidersHorizontal, Sparkles, Star, Store, UsersRound, Utensils, Wrench, X,
} from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { brazilianPhone, businessWhatsApp, whatsappLink } from "@/lib/contact";
import { nicheSuggestions } from "@/lib/niches";
import type { DemoSite, DigitalStatus, Lead, LeadSearch, Stage } from "@/lib/types";
import { MessageTemplates } from "./message-templates";
import { Messages, Pipeline, SiteEditor, SitesOverview } from "./workflow";
import styles from "./dashboard.module.css";

type Screen = { view: "discover" | "pipeline" | "sites" | "messages" | "templates" } | { view: "editor"; slug: string };
type Interpretation = { filters: LeadSearch; source: "openai" | "local" };
type ContactFilter = "all" | "phone" | "whatsapp" | "none";
type ListFilters = {
  location: string;
  category: string;
  status: LeadSearch["status"];
  contact: ContactFilter;
};

const LINKS = [
  { view: "discover", label: "Descobrir leads", icon: Radar },
  { view: "pipeline", label: "Pipeline", icon: Columns3 },
  { view: "sites", label: "Sites de demonstração", icon: Globe2 },
  { view: "messages", label: "Gerador de abordagem", icon: MessageCircle },
  { view: "templates", label: "Mensagens", icon: FileText },
] as const;

const STATUS_LABEL: Record<DigitalStatus, string> = {
  "no-site": "Sem site",
  social: "Só redes sociais",
  outdated: "Site a revisar",
  active: "Site com HTTPS",
};

const DEFAULT_SEARCH: LeadSearch = {
  niche: "",
  location: "São Paulo, SP",
  radius: 10,
  status: "all",
};

const EMPTY_LIST_FILTERS: ListFilters = { location: "", category: "", status: "all", contact: "all" };

function locationWords(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR").split(/[^a-z0-9]+/).filter(Boolean);
}

function matchesListFilters(lead: Lead, filters: ListFilters, location: string[]) {
  if (filters.status !== "all" && lead.digitalStatus !== filters.status) return false;
  if (filters.category && lead.category !== filters.category) return false;
  if (location.length) {
    const words = locationWords(`${lead.city} ${lead.address}`);
    if (!location.every((term) => words.some((word) => term.length <= 2 ? word === term : word.startsWith(term)))) return false;
  }
  const hasPhone = Boolean(lead.phone?.trim());
  const hasWhatsApp = Boolean(whatsappLink(lead));
  if (filters.contact === "phone") return hasPhone;
  if (filters.contact === "whatsapp") return hasWhatsApp;
  if (filters.contact === "none") return !hasPhone && !hasWhatsApp;
  return true;
}

function readScreen(): Screen {
  const hash = window.location.hash.slice(1);
  if (hash === "pipeline" || hash === "sites" || hash === "messages" || hash === "templates") return { view: hash };
  if (hash.startsWith("site/") && /^site\/[a-z0-9-]+$/.test(hash)) {
    return { view: "editor", slug: hash.slice(5) };
  }
  return { view: "discover" };
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error ?? data.message ?? "Ocorreu um erro. Tente novamente.");
  }
  return data;
}

function jsonRequest(method: string, data: object): RequestInit {
  return { method, body: JSON.stringify(data), headers: { "Content-Type": "application/json" } };
}

function displayError(error: unknown) {
  return error instanceof Error ? error.message : "Ocorreu um erro. Tente novamente.";
}

function CompanyIcon({ category }: { category: string }) {
  const normalized = category.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const [kind, Icon] =
    /restaur|aliment|pizz|lanch|cafe|padar|bar\b/.test(normalized) ? ["food", Utensils] :
    /mercad|atacad|mercear|hortifr/.test(normalized) ? ["market", ShoppingBasket] :
    /clinic|saude|odont|estetic|beles|pilates/.test(normalized) ? ["health", Leaf] :
    /oficin|auto|mecanic/.test(normalized) ? ["workshop", Wrench] :
    /industr|metalurg|fabric/.test(normalized) ? ["business", Building2] :
    /loja|moda|roup/.test(normalized) ? ["shop", ShoppingBag] :
    ["business", Store];
  return <span className={`${styles.companyIcon} ${styles[kind]}`}><Icon size={19} strokeWidth={1.8} /></span>;
}

function Company({ lead }: { lead: Lead }) {
  return (
    <div className={styles.company}>
      <CompanyIcon category={lead.category} />
      <div>
        <strong>{lead.name}</strong>
        <span>{lead.category}</span>
      </div>
    </div>
  );
}

function googleMapsUrl(lead: Lead) {
  if (lead.source !== "google" || !lead.mapsUrl) return undefined;

  try {
    const url = new URL(lead.mapsUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
    if (["maps.google.com", "maps.google.com.br", "maps.app.goo.gl"].includes(url.hostname)) return url.href;
    const googleHost = ["google.com", "www.google.com", "google.com.br", "www.google.com.br"].includes(url.hostname);
    const mapsPath = /^\/maps(?:\/|$)/.test(url.pathname);
    if ((googleHost || url.hostname === "goo.gl") && mapsPath) return url.href;
  } catch {
    return undefined;
  }
}

function Contact({ lead, onEdit }: { lead: Lead; onEdit: (lead: Lead) => void }) {
  const whatsapp = businessWhatsApp(lead);
  const phone = lead.source === "google" ? brazilianPhone(lead.phone) : undefined;
  const mapUrl = googleMapsUrl(lead);
  return (
    <div className={styles.contact}>
      <span>{lead.address || lead.city || "Endereço não informado"}</span>
      {lead.source === "google" && (
        lead.phone
          ? phone
            ? <a className={styles.businessPhone} href={`tel:+${phone}`} aria-label={`Ligar para ${lead.name} pelo número do Google Places ${lead.phone}`}>
                <Phone size={13} aria-hidden="true" /> {lead.phone} <small>Google Places</small>
              </a>
            : <span className={styles.phone}>{lead.phone} (Google Places)</span>
          : <small className={styles.secondary}>Telefone indisponível no Google Places</small>
      )}
      <div className={styles.contactActions}>
        {whatsapp && <a className={styles.whatsappLink} href={whatsapp.href} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={13} aria-hidden="true" /> {whatsapp.confirmed ? "Abrir WhatsApp" : "Tentar WhatsApp (a confirmar)"}
        </a>}
        <button type="button" className={styles.contactEdit} onClick={() => onEdit(lead)}>
          {whatsapp?.confirmed ? "Corrigir WhatsApp" : whatsapp ? "Confirmar WhatsApp" : "Adicionar WhatsApp"}
        </button>
        {mapUrl && (
          <a className={styles.mapsLink} href={mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${lead.name} no Google Maps`}>
            <MapPin size={12} aria-hidden="true" /> Ver no Google Maps
          </a>
        )}
      </div>
    </div>
  );
}

function Rating({ lead }: { lead: Lead }) {
  return lead.rating == null ? <span className={styles.secondary}>Sem avaliações</span> : (
    <span className={styles.rating} aria-label={`${lead.rating} estrelas, ${lead.reviewCount ?? 0} avaliações`}>
      <Star size={15} strokeWidth={1.4} />
      <strong>{lead.rating.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}</strong>
      {lead.reviewCount != null && <span>({lead.reviewCount.toLocaleString("pt-BR")})</span>}
    </span>
  );
}

function Status({ lead }: { lead: Lead }) {
  const label = lead.digitalIssue === "slow" ? "Site lento" : lead.digitalIssue === "http" ? "HTTP no cadastro" : STATUS_LABEL[lead.digitalStatus];
  return <span className={`${styles.status} ${styles[lead.digitalStatus]}`}><span />{label}</span>;
}

function Metric({ icon, tone, label, value }: { icon: ReactNode; tone: string; label: string; value: number }) {
  return (
    <div className={styles.metric}>
      <span className={`${styles.metricIcon} ${styles[tone]}`}>{icon}</span>
      <div>
        <span>{label}</span>
        <strong>{value.toLocaleString("pt-BR")}</strong>
      </div>
    </div>
  );
}

export function Dashboard({ googleEnabled, pagespeedEnabled, aiEnabled, accessEnabled }: {
  googleEnabled: boolean;
  pagespeedEnabled: boolean;
  aiEnabled: boolean;
  accessEnabled: boolean;
}) {
  const [screen, setScreen] = useState<Screen>({ view: "discover" });
  const [leads, setLeads] = useState<Lead[]>([]);
  const [results, setResults] = useState<Lead[]>([]);
  const [listFilters, setListFilters] = useState<ListFilters>(EMPTY_LIST_FILTERS);
  const [sites, setSites] = useState<DemoSite[]>([]);
  const [filters, setFilters] = useState<LeadSearch>(DEFAULT_SEARCH);
  const [currentSearch, setCurrentSearch] = useState(DEFAULT_SEARCH);
  const [prompt, setPrompt] = useState("");
  const [interpreting, setInterpreting] = useState(false);
  const [interpretationNotice, setInterpretationNotice] = useState<{ text: string; error?: boolean }>();
  const [listMode, setListMode] = useState<"table" | "cards">("table");
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [dialog, setDialog] = useState<"settings" | "help" | "profile" | "contact" | "manual">("settings");
  const [contactLead, setContactLead] = useState<Lead>();
  const [contactValue, setContactValue] = useState("");
  const [contactError, setContactError] = useState("");
  const [contactSaving, setContactSaving] = useState(false);
  const locationRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const generating = useRef(false);

  useEffect(() => {
    const syncScreen = () => {
      setScreen(readScreen());
      setMobileNav(false);
    };
    syncScreen();
    window.addEventListener("hashchange", syncScreen);
    return () => window.removeEventListener("hashchange", syncScreen);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function load() {
      const [leadData, siteData] = await Promise.allSettled([
        fetchJson<{ leads: Lead[] }>("/api/leads"),
        fetchJson<{ sites: DemoSite[] }>("/api/sites"),
      ]);
      if (!mounted) return;
      if (leadData.status === "fulfilled") {
        setLeads(leadData.value.leads);
        setResults(leadData.value.leads);
      } else {
        setError(displayError(leadData.reason));
      }
      if (siteData.status === "fulfilled") setSites(siteData.value.sites);
      else setError(displayError(siteData.reason));
      setLoading(false);
    }
    void load();
    return () => { mounted = false; };
  }, []);

  function go(next: Screen) {
    const hash = next.view === "editor" ? `site/${next.slug}` : next.view === "discover" ? "" : next.view;
    if (window.location.hash.slice(1) !== hash) window.location.hash = hash;
    setScreen(next);
    setMobileNav(false);
    setError("");
    window.scrollTo({ top: 0 });
    if (next.view === "sites") {
      void fetchJson<{ sites: DemoSite[] }>("/api/sites")
        .then((data) => setSites(data.sites))
        .catch((failure) => setError(displayError(failure)));
    }
  }

  function openDialog(kind: typeof dialog) {
    setDialog(kind);
    setMobileNav(false);
    dialogRef.current?.showModal();
  }

  function editContact(lead: Lead) {
    setContactLead(lead);
    setContactValue(lead.whatsapp || "");
    setContactError("");
    openDialog("contact");
  }

  async function saveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contactLead || contactSaving) return;
    const value = contactValue.trim();
    if (value && !brazilianPhone(value)) {
      setContactError("Informe um número brasileiro válido com DDD.");
      return;
    }
    setContactSaving(true);
    setContactError("");
    try {
      const { lead } = await fetchJson<{ lead: Lead }>(
        `/api/leads/${encodeURIComponent(contactLead.id)}`, jsonRequest("PATCH", { whatsapp: value }),
      );
      updateLead(lead);
      setSites((previous) => previous.map((site) => site.leadId === lead.id
        ? { ...site, lead: { ...site.lead, whatsapp: lead.whatsapp } }
        : site));
      dialogRef.current?.close();
    } catch (error) {
      setContactError(displayError(error));
    } finally {
      setContactSaving(false);
    }
  }

  async function saveManualLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (contactSaving) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const createPreview = submitter instanceof HTMLButtonElement && submitter.value === "preview";
    if (createPreview && generating.current) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setContactSaving(true);
    setContactError("");
    try {
      const { lead } = await fetchJson<{ lead: Lead }>("/api/leads", jsonRequest("POST", values));
      updateLead(lead);
      setResults((previous) => [lead, ...previous]);
      dialogRef.current?.close();
      if (createPreview) await generate(lead.id, lead);
    } catch (failure) {
      setContactError(displayError(failure));
    } finally {
      setContactSaving(false);
    }
  }

  function updateFilters<K extends keyof LeadSearch>(key: K, value: LeadSearch[K]) {
    setFilters((previous) => ({ ...previous, [key]: value }));
  }

  function updateLead(lead: Lead) {
    setLeads((previous) => previous.some((item) => item.id === lead.id)
      ? previous.map((item) => item.id === lead.id ? lead : item)
      : [lead, ...previous]);
    setResults((previous) => previous.map((item) => item.id === lead.id ? lead : item));
  }

  function updateSite(site: DemoSite) {
    setSites((previous) => previous.some((item) => item.slug === site.slug)
      ? previous.map((item) => item.slug === site.slug ? site : item)
      : [site, ...previous]);
  }

  async function interpretSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (interpreting || searching || !prompt.trim()) return;

    setInterpreting(true);
    setInterpretationNotice(undefined);
    try {
      const { filters: suggested, source: interpretationSource } = await fetchJson<Interpretation>(
        "/api/leads/interpret", jsonRequest("POST", { prompt: prompt.trim() }),
      );
      setFilters(suggested);
      const origin = interpretationSource === "openai" ? "Filtros sugeridos pela IA." : "Filtros sugeridos pelo assistente local.";
      const needsLocation = !suggested.location.trim();
      setInterpretationNotice({ text: `${origin} ${needsLocation ? "Informe a localização para buscar." : "Revise antes de buscar."}` });
      if (needsLocation) locationRef.current?.focus();
    } catch (failure) {
      setInterpretationNotice({ text: displayError(failure), error: true });
    } finally {
      setInterpreting(false);
    }
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (interpreting || searching) return;
    setError("");
    setSearching(true);
    try {
      const data = await fetchJson<{ leads: Lead[] }>(
        "/api/leads/search", jsonRequest("POST", filters),
      );
      setResults(data.leads);
      setListFilters(EMPTY_LIST_FILTERS);
      setCurrentSearch(filters);
      setLeads((previous) => {
        const merged = new Map(previous.map((lead) => [lead.id, lead]));
        data.leads.forEach((lead) => merged.set(lead.id, lead));
        return [...merged.values()];
      });
    } catch (failure) {
      setError(displayError(failure));
    } finally {
      setSearching(false);
    }
  }

  async function generate(id: string, newLead?: Lead) {
    if (generating.current) return;
    const lead = newLead ?? leads.find((item) => item.id === id);
    if (lead?.siteSlug && sites.some((site) => site.slug === lead.siteSlug)) {
      go({ view: "editor", slug: lead.siteSlug });
      return;
    }
    generating.current = true;
    setBusyId(id);
    setError("");
    try {
      const data = await fetchJson<{ site: DemoSite; lead?: Lead }>("/api/sites", jsonRequest("POST", { leadId: id }));
      updateSite(data.site);
      if (data.lead) updateLead(data.lead);
      else if (lead) {
        updateLead({ ...lead, siteSlug: data.site.slug, stage: lead.stage === "found" ? "generated" : lead.stage });
      }
      go({ view: "editor", slug: data.site.slug });
    } catch (failure) {
      const message = displayError(failure);
      setError(newLead ? `O lead foi salvo. A prévia não pôde ser criada. ${message}` : message);
    } finally {
      generating.current = false;
      setBusyId(undefined);
    }
  }

  async function move(id: string, stage: Stage) {
    setError("");
    try {
      const data = await fetchJson<{ lead: Lead }>(`/api/leads/${encodeURIComponent(id)}`, jsonRequest("PATCH", { stage }));
      updateLead(data.lead);
    } catch (failure) {
      setError(displayError(failure));
      throw failure;
    }
  }

  async function signOut() {
    setError("");
    try {
      const response = await fetch("/api/session", { method: "DELETE" });
      if (!response.ok) throw new Error("Não foi possível sair. Tente novamente.");
      window.location.assign("/acesso");
    } catch (failure) {
      dialogRef.current?.close();
      setError(displayError(failure));
    }
  }

  function action(lead: Lead) {
    return (
      <button
        type="button"
        className={styles.generate}
        onClick={() => void generate(lead.id)}
        disabled={Boolean(busyId)}
        aria-label={lead.siteSlug ? `Editar site de ${lead.name}` : `Gerar site demonstração para ${lead.name}`}
      >
        {busyId === lead.id ? <LoaderCircle className={styles.spin} size={15} /> : lead.siteSlug ? <Globe2 size={15} /> : <Sparkles size={15} />}
        {busyId === lead.id ? "Gerando…" : lead.siteSlug ? "Editar site" : "Gerar site demonstração"}
      </button>
    );
  }

  const location = locationWords(listFilters.location);
  const hasListFilters = location.length > 0 || Boolean(listFilters.category) || listFilters.status !== "all" || listFilters.contact !== "all";
  const visibleResults = hasListFilters ? results.filter((lead) => matchesListFilters(lead, listFilters, location)) : results;
  const categories = [...new Set(results.map(({ category }) => category).filter(Boolean))]
    .sort((first, second) => first.localeCompare(second, "pt-BR"));
  function updateListFilter<K extends keyof ListFilters>(key: K, value: ListFilters[K]) {
    setListFilters((previous) => ({ ...previous, [key]: value }));
  }

  const navView = screen.view === "editor" ? "sites" : screen.view;
  const activeLabel = LINKS.find(({ view }) => view === navView)?.label;
  const editedSite = screen.view === "editor" ? sites.find(({ slug }) => slug === screen.slug) : undefined;
  const currentSiteLead = editedSite && leads.find((lead) => lead.id === editedSite.leadId);
  const opportunities = leads.filter((lead) => lead.digitalStatus !== "active").length;

  return (
    <div className={styles.shell}>
      {mobileNav && <button type="button" className={styles.scrim} aria-label="Fechar navegação" onClick={() => setMobileNav(false)} />}
      <aside className={`${styles.sidebar} ${mobileNav ? styles.sidebarOpen : ""}`}>
        <button type="button" className={styles.brand} onClick={() => go({ view: "discover" })}>
          <Image src="/brand-icon.svg" alt="" width={36} height={36} priority />
          <span>Rastro<span>Lead</span></span>
        </button>
        <nav aria-label="Navegação principal" className={styles.navigation}>
          <span className={styles.navLabel}>Workspace</span>
          {LINKS.map(({ view, label, icon: Icon }) => (
            <button key={view} type="button" aria-current={view === navView ? "page" : undefined} className={styles.navItem} onClick={() => go({ view })}>
              <Icon size={19} strokeWidth={1.8} />{label}
            </button>
          ))}
          <span className={styles.navLabel}>Preferências</span>
          <button type="button" className={styles.navItem} onClick={() => openDialog("settings")}>
            <Settings2 size={19} strokeWidth={1.8} />Configurações
          </button>
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.connection}>
            <span className={styles.connectionIcon}><Globe2 size={18} strokeWidth={1.9} /></span>
            <strong>Google Places</strong>
            <p>{googleEnabled ? "Busca de negócios conectada." : "Chave ainda não configurada."}</p>
            <button type="button" onClick={() => openDialog("settings")}>Ver integrações</button>
          </div>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.breadcrumb}>
            <button type="button" className={`${styles.iconButton} ${styles.mobileMenu}`} aria-expanded={mobileNav} aria-label="Abrir navegação" onClick={() => setMobileNav(!mobileNav)}><Menu size={22} /></button>
            <span className={styles.breadcrumbRoot}>Workspace</span>
            <ChevronRight className={styles.breadcrumbDivider} size={14} />
            <strong>{activeLabel}</strong>
          </div>
          <div className={styles.topActions}>
            <button type="button" className={styles.iconButton} aria-label="Ajuda" title="Ajuda" onClick={() => openDialog("help")}><CircleHelp size={20} strokeWidth={1.7} /></button>
            <span className={styles.topDivider} />
            <button type="button" className={styles.profile} aria-label="Meu workspace" onClick={() => openDialog("profile")}>
              <span className={styles.avatar}>RL</span>
              <span className={styles.profileLabel}>Meu workspace</span>
              <ChevronDown className={styles.profileLabel} size={15} />
            </button>
          </div>
        </header>

        <main className={styles.main}>
          {error && <div className={styles.error} role="alert"><span>{error}</span><button type="button" aria-label="Dispensar aviso" onClick={() => setError("")}><X size={17} /></button></div>}
          {screen.view === "discover" && (
            <>
              <div className={styles.pageHeader}>
                <div>
                  <h1>Descobrir leads</h1>
                  <p>Encontre negócios locais e transforme sua presença digital em oportunidades.</p>
                </div>
                <div className={styles.pageActions}>
                  <button type="button" className={styles.secondaryButton} onClick={() => go({ view: "pipeline" })}>
                    <Columns3 size={16} strokeWidth={1.8} /> Ver pipeline
                  </button>
                  <button type="button" className={styles.secondaryButton} disabled={loading || Boolean(busyId)} onClick={() => {
                    setContactError("");
                    openDialog("manual");
                  }}><MessageCircle size={16} /> Cadastrar lead</button>
                </div>
              </div>

              <section className={styles.hero} aria-label="Radar de oportunidades">
                <div className={styles.heroArt} aria-hidden="true" />
                <div className={styles.heroContents}>
                  <span className={styles.heroLabel}><Radar size={15} /> Radar de oportunidades</span>
                  <h2>Seu próximo cliente<br />está mais perto.</h2>
                  <p>Encontre empresas, crie prévias de sites e faça abordagens personalizadas.</p>
                </div>
              </section>

              <div className={styles.metrics} aria-label="Resumo do workspace">
                <Metric icon={<UsersRound size={21} strokeWidth={1.8} />} tone="metricPurple" label="Leads encontrados" value={leads.length} />
                <Metric icon={<Radar size={21} strokeWidth={1.8} />} tone="metricOrange" label="Oportunidades digitais" value={opportunities} />
                <Metric icon={<Globe2 size={21} strokeWidth={1.8} />} tone="metricMint" label="Sites gerados" value={sites.length} />
              </div>

              <form className={styles.assistedSearch} onSubmit={interpretSearch} aria-labelledby="assisted-search-heading" aria-busy={interpreting}>
                <div className={styles.assistedSearchHeading}>
                  <span className={styles.assistedSearchIcon}><Sparkles size={18} aria-hidden="true" /></span>
                  <div>
                    <h2 id="assisted-search-heading">Buscar com IA</h2>
                    <p id="assisted-search-instructions">Descreva o que procura e revise os filtros antes de buscar.</p>
                  </div>
                </div>
                <div className={styles.assistedSearchEntry}>
                  <input
                    type="search"
                    aria-label="Descreva sua busca"
                    aria-describedby="assisted-search-instructions"
                    placeholder="Ex. restaurantes em São Paulo, até 10 km, com nota acima de 4,5 e sem site"
                    value={prompt}
                    maxLength={500}
                    required
                    disabled={interpreting}
                    onChange={(event) => {
                      setPrompt(event.target.value);
                      setInterpretationNotice(undefined);
                    }}
                  />
                  <button type="submit" className={styles.secondaryButton} disabled={interpreting || searching || !prompt.trim()}>
                    {interpreting ? <LoaderCircle size={16} className={styles.spin} aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
                    {interpreting ? "Interpretando…" : "Preencher filtros"}
                  </button>
                </div>
                {interpretationNotice && <p className={interpretationNotice.error ? styles.interpretationError : styles.interpretationNotice}
                  role={interpretationNotice.error ? "alert" : "status"}>{interpretationNotice.text}</p>}
              </form>

              <form className={styles.filters} onSubmit={search} aria-label="Buscar negócios locais">
                <label>
                  <span>Segmento</span>
                  <span className={styles.field}><Search size={16} /><input type="search" value={filters.niche} onChange={(event) => updateFilters("niche", event.target.value)} list="niche-suggestions" placeholder="Ex. pet shop, academia" maxLength={100} /></span>
                </label>
                <datalist id="niche-suggestions">{nicheSuggestions.map((niche) => <option key={niche} value={niche} />)}</datalist>
                <label>
                  <span>Localização</span>
                  <span className={styles.field}><MapPin size={17} /><input ref={locationRef} value={filters.location} onChange={(event) => updateFilters("location", event.target.value)} placeholder="Cidade, bairro ou CEP" maxLength={150} required /></span>
                </label>
                <label>
                  <span>Raio (km)</span>
                  <span className={styles.field}><input className={styles.numericInput} type="number" inputMode="decimal" min={0.5} max={100} step="any"
                    value={Number.isFinite(filters.radius) ? filters.radius : ""} onChange={(event) => updateFilters("radius", event.target.valueAsNumber)} required /></span>
                </label>
                <label>
                  <span>Presença digital</span>
                  <span className={styles.field}><select value={filters.status} onChange={(event) => updateFilters("status", event.target.value as LeadSearch["status"])}>
                    <option value="all">Todos os status</option>
                    <option value="no-site">Apenas sem site</option>
                    <option value="social">Só redes sociais</option>
                    <option value="outdated">Site lento ou HTTP</option>
                    <option value="active">Site com HTTPS</option>
                  </select><ChevronDown size={15} /></span>
                </label>
                <label>
                  <span>Nota mínima</span>
                  <span className={styles.field}><Star size={15} aria-hidden="true" /><input type="number" inputMode="decimal" min={1} max={5} step="any"
                    value={filters.minRating ?? ""} onChange={(event) => updateFilters("minRating", event.target.value === "" ? undefined : event.target.valueAsNumber)}
                    placeholder="Todas" /></span>
                </label>
                <button type="submit" className={styles.primaryButton} disabled={!googleEnabled || searching || loading || interpreting}>
                  {searching ? <LoaderCircle size={17} className={styles.spin} /> : <Search size={17} strokeWidth={2} />}
                  {searching ? "Buscando…" : "Buscar leads"}
                </button>
              </form>

              {!googleEnabled && (
                <div className={styles.integrationNotice}>
                  <MapPin size={17} aria-hidden="true" />
                  <p>Configure o Google Places para buscar empresas. Você já pode cadastrar um lead real manualmente.</p>
                  <button type="button" className={styles.secondaryButton} onClick={() => openDialog("settings")}>Ver configuração</button>
                </div>
              )}

              <section aria-labelledby="results-heading" className={styles.results}>
                <div className={styles.resultsHeader}>
                  <div>
                    <div className={styles.resultsTitle}>
                      <h2 id="results-heading">Resultados da busca</h2>
                      {!loading && <span role="status">{hasListFilters ? `${visibleResults.length} de ${results.length}` : results.length}</span>}
                    </div>
                    <p aria-live="polite">
                      {loading ? "Carregando negócios…" :
                        currentSearch === DEFAULT_SEARCH ? "Empresas salvas no workspace" :
                        `Empresas em ${currentSearch.location}`}
                    </p>
                    {!loading && visibleResults.some((lead) => lead.source === "google") && <p className={styles.resultSource}>Dados do Google Maps</p>}
                  </div>
                  <div className={styles.viewToggle} aria-label="Visualização dos resultados">
                    <button type="button" title="Tabela" aria-label="Ver como tabela" aria-pressed={listMode === "table"} onClick={() => setListMode("table")}><List size={18} strokeWidth={2} /></button>
                    <button type="button" title="Cards" aria-label="Ver como cards" aria-pressed={listMode === "cards"} onClick={() => setListMode("cards")}><Grid2X2 size={16} strokeWidth={1.9} /></button>
                  </div>
                </div>
                {results.length > 0 && (
                  <section className={styles.listFilters} aria-labelledby="filter-results-title">
                    <div className={styles.listFiltersHeader}>
                      <h3 id="filter-results-title"><SlidersHorizontal size={16} aria-hidden="true" /> Filtrar lista</h3>
                      {hasListFilters && <button type="button" onClick={() => setListFilters(EMPTY_LIST_FILTERS)}>Limpar filtros da lista</button>}
                    </div>
                    <div className={styles.listFiltersFields}>
                      <label>
                        <span>Local na lista</span>
                        <span className={styles.field}><MapPin size={16} aria-hidden="true" />
                          <input type="search" value={listFilters.location} onChange={(event) => updateListFilter("location", event.target.value)} placeholder="Cidade, bairro ou UF" />
                        </span>
                      </label>
                      <label>
                        <span>Segmento na lista</span>
                        <span className={styles.field}>
                          <select value={listFilters.category} onChange={(event) => updateListFilter("category", event.target.value)}>
                            <option value="">Todos os segmentos</option>
                            {categories.map((category) => <option value={category} key={category}>{category}</option>)}
                          </select><ChevronDown size={15} aria-hidden="true" />
                        </span>
                      </label>
                      <label>
                        <span>Presença digital na lista</span>
                        <span className={styles.field}>
                          <select value={listFilters.status} onChange={(event) => updateListFilter("status", event.target.value as ListFilters["status"])}>
                            <option value="all">Todos os status</option>
                            {Object.entries(STATUS_LABEL).map(([status, label]) => <option value={status} key={status}>{label}</option>)}
                          </select><ChevronDown size={15} aria-hidden="true" />
                        </span>
                      </label>
                      <label>
                        <span>Contato na lista</span>
                        <span className={styles.field}>
                          <select value={listFilters.contact} onChange={(event) => updateListFilter("contact", event.target.value as ContactFilter)}>
                            <option value="all">Todos os contatos</option>
                            <option value="phone">Com telefone comercial</option>
                            <option value="whatsapp">Com WhatsApp confirmado</option>
                            <option value="none">Sem telefone ou WhatsApp</option>
                          </select><ChevronDown size={15} aria-hidden="true" />
                        </span>
                      </label>
                    </div>
                  </section>
                )}
                {visibleResults.length === 0 ? (
                  <div className={styles.empty} aria-live="polite">
                    <span>{loading ? <LoaderCircle size={24} className={styles.spin} /> : <Search size={24} />}</span>
                    <h3>{loading ? "Carregando leads" : hasListFilters ? "Nenhuma empresa corresponde aos filtros da lista" : currentSearch === DEFAULT_SEARCH ? "Nenhuma empresa salva" : "Nenhum lead encontrado"}</h3>
                    {!loading && googleEnabled && !hasListFilters && <p>Informe a região e o segmento ou amplie o raio da busca.</p>}
                  </div>
                ) : (
                  <div className={listMode === "cards" ? styles.cardMode : ""}>
                    {listMode === "table" && <div className={styles.tableWrap}>
                      <table className={styles.table}>
                        <thead><tr><th scope="col">Empresa</th><th scope="col">Endereço e contato</th><th scope="col">Avaliação</th><th scope="col">Status digital</th><th scope="col">Ação</th></tr></thead>
                        <tbody>{visibleResults.map((lead) => (
                          <tr key={lead.id}>
                            <td><Company lead={lead} /></td>
                            <td><Contact lead={lead} onEdit={editContact} /></td>
                            <td><Rating lead={lead} /></td>
                            <td><Status lead={lead} /></td>
                            <td>{action(lead)}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </div>}
                    <div className={styles.cards}>{visibleResults.map((lead) => (
                      <article key={lead.id} className={styles.card}>
                        <Company lead={lead} />
                        <Contact lead={lead} onEdit={editContact} />
                        <div className={styles.cardMeta}><Rating lead={lead} /><Status lead={lead} /></div>
                        {action(lead)}
                      </article>
                    ))}</div>
                  </div>
                )}
              </section>
            </>
          )}
          {screen.view === "pipeline" && <Pipeline leads={leads} onStageChange={move} onGenerate={generate} onOpenSite={(slug) => go({ view: "editor", slug })} busyId={busyId} />}
          {screen.view === "templates" && <MessageTemplates leads={leads} />}
          {screen.view === "messages" && <Messages leads={leads} onDiscover={() => go({ view: "discover" })} />}
          {screen.view === "sites" && <SitesOverview sites={sites} onOpenSite={(slug) => go({ view: "editor", slug })} onDiscover={() => go({ view: "discover" })} />}
          {screen.view === "editor" && (editedSite ?
            <SiteEditor key={editedSite.slug} site={currentSiteLead ? { ...editedSite, lead: { ...editedSite.lead, stage: currentSiteLead.stage } } : editedSite} onSiteChange={updateSite} onBack={() => go({ view: "sites" })} onMarkSent={(id) => move(id, "sent")} /> :
            <div className={styles.empty} aria-live="polite"><h1>{loading ? "Carregando site…" : "Prévia indisponível"}</h1><button type="button" className={styles.secondaryButton} onClick={() => go({ view: "sites" })}>Voltar para sites</button></div>
          )}
        </main>
      </div>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="dialog-title" onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}>
        <div className={styles.dialogBody}>
          <div className={styles.dialogHeading}>
            <h2 id="dialog-title">{dialog === "settings" ? "Integrações" : dialog === "help" ? "Como usar o RastroLead" : dialog === "contact" ? "WhatsApp do estabelecimento" : dialog === "manual" ? "Cadastrar lead" : "Meu workspace"}</h2>
            <button type="button" className={styles.iconButton} aria-label="Fechar" onClick={() => dialogRef.current?.close()}><X size={20} /></button>
          </div>
          {dialog === "settings" && <>
            <div className={styles.integration}><MapPin size={20} /><div><strong>Google Places</strong><small>{googleEnabled ? "Chave configurada" : "Chave ainda não configurada"}</small></div></div>
            <div className={styles.integration}><Gauge size={20} /><div><strong>Google PageSpeed</strong><small>{pagespeedEnabled ? "Auditoria de desempenho habilitada" : "Auditoria de desempenho opcional"}</small></div></div>
            <div className={styles.integration}><Sparkles size={20} /><div><strong>OpenAI</strong><small>{aiEnabled ? "Chave configurada" : "Usando textos por segmento"}</small></div></div>
            <div className={styles.integration}><Phone size={20} /><div><strong>WhatsApp</strong><small>Links diretos com mensagem pronta</small></div></div>
            {!googleEnabled && <p>Adicione <code>GOOGLE_PLACES_API_KEY</code> ao arquivo <code>.env.local</code> do projeto com uma chave habilitada para a Places API (New) e reinicie o RastroLead.</p>}
          </>}
          {dialog === "help" && <ol className={styles.helpList}>
            <li>Busque empresas pelo segmento, região e presença digital.</li>
            <li>Gere um site demonstração, ajuste a prévia e publique o link.</li>
            <li>Copie a abordagem que preferir e acompanhe a venda no pipeline.</li>
          </ol>}
          {dialog === "contact" && contactLead && (
            <form className={styles.contactForm} onSubmit={saveContact}>
              <p>Informe o número com WhatsApp que você confirmou com {contactLead.name}.</p>
              {brazilianPhone(contactLead.phone) && !contactLead.whatsapp && <small>Telefone no Google Places: {contactLead.phone}</small>}
              <label>WhatsApp com DDD
                <input type="tel" value={contactValue} onChange={(event) => setContactValue(event.target.value)}
                  placeholder="(11) 9XXXX-XXXX" maxLength={40} />
              </label>
              {contactLead.whatsapp && <small>Para remover o atalho, deixe o campo vazio e salve.</small>}
              {contactError && <p role="alert">{contactError}</p>}
              <button className={styles.primaryButton} disabled={contactSaving || (!contactLead.whatsapp && !contactValue.trim())}>Salvar contato</button>
            </form>
          )}
          {dialog === "manual" && (
            <form className={styles.contactForm} onSubmit={saveManualLead}>
              <p>Cadastre uma empresa real e use o número que você confirmou com ela.</p>
              <label>Nome real da empresa<input name="name" required maxLength={120} /></label>
              <label>Segmento<input name="category" required maxLength={100} list="niche-suggestions" /></label>
              <label>Cidade<input name="city" required maxLength={120} /></label>
              <label>Endereço (opcional)<input name="address" maxLength={220} /></label>
              <label>WhatsApp confirmado com DDD<input name="whatsapp" type="tel" required maxLength={40} placeholder="(11) 9XXXX-XXXX" /></label>
              {contactError && <p role="alert">{contactError}</p>}
              <div className={styles.contactFormActions}>
                <button type="submit" className={styles.secondaryButton} disabled={contactSaving}>Salvar lead</button>
                <button type="submit" value="preview" className={styles.primaryButton} disabled={contactSaving || Boolean(busyId)}>
                  <Sparkles size={16} /> Salvar e criar prévia
                </button>
              </div>
            </form>
          )}
          {dialog === "profile" && <>
            <p>{accessEnabled ? "O acesso à operação está protegido por senha." : "Acesso local sem senha configurada."}</p>
            {accessEnabled && <button type="button" className={styles.secondaryButton} onClick={() => void signOut()}><LogOut size={17} /> Sair</button>}
          </>}
        </div>
      </dialog>
    </div>
  );
}
