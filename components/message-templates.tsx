"use client";

import { Copy, FileText, Plus, Save } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { type MessageTemplate, personalizeTemplate, templateLimits, templateVariables } from "@/lib/message-templates";
import type { Lead } from "@/lib/types";
import { copyToClipboard } from "./workflow";
import styles from "./workflow.module.css";

const blankTemplate: MessageTemplate = { id: "", name: "", body: "" };

export function MessageTemplates({ leads }: { leads: Lead[] }) {
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [draft, setDraft] = useState(blankTemplate);
  const [leadId, setLeadId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const lead = leads.find(({ id }) => id === leadId);
  const companies = [...leads].sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
  const preview = personalizeTemplate(draft.body, lead);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/message-templates", { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json() as { templates: MessageTemplate[] };
        if (!controller.signal.aborted) setTemplates(data.templates);
      } catch {
        if (!controller.signal.aborted) setNotice({ text: "Não foi possível carregar os templates.", error: true });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  function open(template: MessageTemplate) {
    setDraft(template);
    setNotice(undefined);
  }

  function insertVariable(variable: string) {
    const field = bodyRef.current;
    if (!field) return;
    const token = `{${variable}}`;
    const { selectionStart: start, selectionEnd: end } = field;
    const next = draft.body.slice(0, start) + token + draft.body.slice(end);
    if (next.length > templateLimits.body) return;
    setDraft({ ...draft, body: next });
    window.requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + token.length, start + token.length);
    });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || loading) return;
    setSaving(true);
    setNotice(undefined);
    try {
      const url = draft.id ? `/api/message-templates/${encodeURIComponent(draft.id)}` : "/api/message-templates";
      const response = await fetch(url, {
        method: draft.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: draft.name, body: draft.body }),
      });
      const result = await response.json() as { template?: MessageTemplate; error?: string };
      if (!response.ok || !result.template) throw new Error(result.error ?? "Não foi possível salvar o template.");
      const saved = result.template;
      setTemplates((previous) => [saved, ...previous.filter(({ id }) => id !== saved.id)]);
      setDraft(saved);
      setNotice({ text: "Template salvo." });
    } catch (failure) {
      setNotice({ text: failure instanceof Error ? failure.message : "Não foi possível salvar o template.", error: true });
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    try {
      await copyToClipboard(preview.text);
      setNotice({ text: "Texto copiado." });
    } catch {
      setNotice({ text: "Selecione o texto para copiar manualmente.", error: true });
    }
  }

  return (
    <div className={styles.workflow}>
      <header className={styles.screenHeader}>
        <div><h1>Mensagens</h1><p>Salve seus templates e use os dados da empresa para personalizar cada mensagem.</p></div>
      </header>
      <div className={styles.templateToolbar}>
        <label className={styles.field}>Templates salvos
          <select value={draft.id} disabled={loading || saving} onChange={(event) => {
            open(templates.find(({ id }) => id === event.target.value) ?? blankTemplate);
          }}>
            <option value="">{loading ? "Carregando templates…" : "Selecione um template"}</option>
            {templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
          </select>
        </label>
        <button className={styles.secondaryButton} type="button" disabled={saving} onClick={() => open(blankTemplate)}>
          <Plus size={15} aria-hidden="true" /> Novo template
        </button>
      </div>

      <div className={styles.messageComposer}>
        <form className={styles.messageCard} onSubmit={save}>
          <label className={styles.field}>Nome do template
            <input required maxLength={templateLimits.name} value={draft.name} disabled={saving}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Primeiro contato" />
          </label>
          <div className={styles.templateVariables} role="group" aria-label="Inserir variáveis">
            {templateVariables.map((variable) => (
              <button type="button" className={styles.textButton} key={variable} disabled={saving}
                onClick={() => insertVariable(variable)} aria-label={`Inserir {${variable}}`}>
                {`{${variable}}`}
              </button>
            ))}
          </div>
          <label className={styles.field}>Texto do template
            <textarea ref={bodyRef} required rows={8} className={styles.messageBody} disabled={saving} maxLength={templateLimits.body}
              value={draft.body} onChange={(event) => setDraft({ ...draft, body: event.target.value })}
              placeholder="Olá, equipe de {nome_empresa}!" />
          </label>
          <button className={styles.primaryButton} type="submit" disabled={saving || loading}>
            <Save size={15} aria-hidden="true" /> {saving ? "Salvando…" : "Salvar template"}
          </button>
        </form>

        <section className={styles.messageCard} aria-label="Prévia do template">
          <h2 className={styles.messageHeader}><FileText size={15} aria-hidden="true" /> Prévia da mensagem</h2>
          <label className={styles.field}>Empresa para personalizar
            <select value={leadId} onChange={(event) => { setLeadId(event.target.value); setNotice(undefined); }}>
              <option value="">Selecione uma empresa</option>
              {companies.map((company) => <option key={company.id} value={company.id}>{company.name} — {company.city}</option>)}
            </select>
          </label>
          <label className={styles.field}>Texto da prévia
            <textarea className={styles.messageBody} readOnly value={preview.text} rows={8} />
          </label>
          {preview.missing.length > 0 && <p className={styles.editorIntro}>
            Dados indisponíveis para {preview.missing.join(", ")}.
          </p>}
          <div className={styles.messageFooter}>
            <button className={styles.secondaryButton} type="button" disabled={!preview.text.trim()} onClick={() => void copy()}>
              <Copy size={14} aria-hidden="true" /> {lead ? "Copiar mensagem" : "Copiar template"}
            </button>
          </div>
        </section>
      </div>
      {notice && <p className={styles.editorIntro} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    </div>
  );
}
