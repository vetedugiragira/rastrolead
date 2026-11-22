import { randomUUID } from "node:crypto";
import { isEstablishmentPhoto, missingPhotoMessage, uploadedPhotoId } from "./establishment-photo";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { DemoSite, Lead, LeadSource } from "./types";

const globals = globalThis as typeof globalThis & { rastroLeadDatabase?: DatabaseSync };

function database() {
  if (globals.rastroLeadDatabase) return globals.rastroLeadDatabase;

  const directory = resolve(/* turbopackIgnore: true */ process.env.RASTROLEAD_DATA_DIR || ".rastrolead");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(resolve(directory, "rastrolead.sqlite"));
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY,
      stage TEXT NOT NULL CHECK (stage IN ('found', 'generated', 'sent', 'negotiating', 'closed')),
      data TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sites (
      slug TEXT PRIMARY KEY,
      lead_id TEXT NOT NULL UNIQUE REFERENCES leads(id),
      updated_at TEXT NOT NULL,
      data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS establishment_photos (
      id TEXT PRIMARY KEY,
      site_slug TEXT NOT NULL REFERENCES sites(slug),
      mime TEXT NOT NULL,
      bytes BLOB NOT NULL
    );
  `);
  globals.rastroLeadDatabase = db;
  return db;
}

function transact<T>(run: (db: DatabaseSync) => T): T {
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = run(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

const selectLead = `
  SELECT leads.data, leads.stage, sites.slug
  FROM leads LEFT JOIN sites ON sites.lead_id = leads.id
`;

function readLead(row: { [key: string]: unknown }): Lead {
  const lead = JSON.parse(row.data as string) as Lead;
  return {
    ...lead,
    stage: row.stage as Lead["stage"],
    siteSlug: typeof row.slug === "string" ? row.slug : undefined,
  };
}

function lookupLead(db: DatabaseSync, id: string): Lead | undefined {
  const row = db.prepare(`${selectLead} WHERE leads.id = ?`).get(id);
  return row && readLead(row);
}

export function getLead(id: string): Lead | undefined {
  return lookupLead(database(), id);
}

export function listLeads(source?: LeadSource): Lead[] {
  const db = database();
  if (!source) return db.prepare(`${selectLead} ORDER BY leads.rowid`).all().map(readLead);
  return db.prepare(`${selectLead} WHERE json_extract(leads.data, '$.source') IN (?, 'manual') ORDER BY CASE WHEN json_extract(leads.data, '$.source') = 'manual' THEN 0 ELSE 1 END, leads.rowid`)
    .all(source)
    .map(readLead);
}

export function seedLeads(leads: Lead[]) {
  transact((db) => {
    const insert = db.prepare(`
      INSERT INTO leads (id, stage, data) VALUES (?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET data = excluded.data WHERE leads.data <> excluded.data
    `);
    for (const lead of leads) insert.run(lead.id, lead.stage, JSON.stringify(lead));
  });
}

export function putLeads(leads: Lead[]): Lead[] {
  if (leads.length === 0) return [];

  return transact((db) => {
    const upsert = db.prepare(`
      INSERT INTO leads (id, stage, data) VALUES (?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET data = json_patch(
        json_remove(leads.data, '$.phone', '$.rating', '$.reviewCount', '$.website', '$.mapsUrl', '$.digitalIssue'),
        excluded.data
      )
    `);
    for (const lead of leads) upsert.run(lead.id, lead.stage, JSON.stringify(lead));
    return leads.map((lead) => lookupLead(db, lead.id) ?? lead);
  });
}

export function setLeadStage(id: string, stage: Lead["stage"]): Lead | undefined {
  return transact((db) => {
    const { changes } = db.prepare("UPDATE leads SET stage = ? WHERE id = ?").run(stage, id);
    return changes ? lookupLead(db, id) : undefined;
  });
}

export function setLeadWhatsApp(id: string, whatsapp: string): Lead | undefined {
  return transact((db) => {
    const lead = lookupLead(db, id);
    if (!lead || lead.source === "demo") return;
    db.prepare("UPDATE leads SET data = json_set(data, '$.whatsapp', ?) WHERE id = ?").run(whatsapp, id);
    return lookupLead(db, id);
  });
}

export function saveEstablishmentPhoto(slug: string, mime: string, bytes: Uint8Array) {
  const id = randomUUID();
  database().prepare("INSERT INTO establishment_photos (id, site_slug, mime, bytes) VALUES (?, ?, ?, ?)")
    .run(id, slug, mime, bytes);
  return id;
}

export function getEstablishmentPhoto(id: string) {
  const row = database().prepare(`
    SELECT p.mime, p.bytes, sites.data FROM establishment_photos p JOIN sites ON p.site_slug = sites.slug
    WHERE p.id = ?
  `).get(id);
  if (!row) return;
  const site: DemoSite = JSON.parse(row.data as string);
  return {
    mime: row.mime as string,
    bytes: row.bytes as Uint8Array,
    public: site.published && uploadedPhotoId(site.heroImage) === id,
  };
}

const selectSite = `
  SELECT sites.data, leads.stage, json_extract(leads.data, '$.whatsapp') AS whatsapp FROM sites JOIN leads ON leads.id = sites.lead_id
`;

function readSite(row: { [key: string]: unknown }): DemoSite {
  const site = JSON.parse(row.data as string) as DemoSite;
  return { ...site, lead: { ...site.lead, stage: row.stage as Lead["stage"], siteSlug: site.slug, whatsapp: typeof row.whatsapp === "string" ? row.whatsapp : undefined } };
}

function lookupSite(db: DatabaseSync, leadId: string): DemoSite | undefined {
  const row = db.prepare(`${selectSite} WHERE sites.lead_id = ?`).get(leadId);
  return row && readSite(row);
}

export function getSiteByLeadId(leadId: string): DemoSite | undefined {
  return lookupSite(database(), leadId);
}

function lookupSiteBySlug(db: DatabaseSync, slug: string): DemoSite | undefined {
  const row = db.prepare(`${selectSite} WHERE sites.slug = ?`).get(slug);
  return row && readSite(row);
}

export function getSiteBySlug(slug: string): DemoSite | undefined {
  return lookupSiteBySlug(database(), slug);
}

export function listSites(): DemoSite[] {
  return database()
    .prepare(`${selectSite} ORDER BY sites.updated_at DESC`)
    .all()
    .map(readSite);
}

function writeSiteUpdate(db: DatabaseSync, site: DemoSite) {
  db.prepare("UPDATE sites SET data = ?, updated_at = ? WHERE slug = ?").run(
    JSON.stringify(site),
    site.updatedAt,
    site.slug,
  );
  return site;
}

export function saveSite(site: DemoSite, { insertOnly = false } = {}): DemoSite {
  return transact((db) => {
    const existing = lookupSite(db, site.leadId);
    if (existing) {
      if (insertOnly) return existing;
      return writeSiteUpdate(db, {
        ...existing,
        ...site,
        slug: existing.slug,
        lead: { ...site.lead, stage: existing.lead.stage, siteSlug: existing.slug },
      });
    }

    db.prepare("INSERT INTO sites (slug, lead_id, updated_at, data) VALUES (?, ?, ?, ?)").run(
      site.slug,
      site.leadId,
      site.updatedAt,
      JSON.stringify(site),
    );
    db.prepare("UPDATE leads SET stage = 'generated' WHERE id = ? AND stage = 'found'").run(site.leadId);
    const saved = lookupSite(db, site.leadId);
    if (!saved) throw new Error("Site não encontrado após a geração.");
    return saved;
  });
}

type SiteChanges = Partial<Omit<DemoSite, "slug" | "leadId" | "lead" | "activationRequestedAt">>;

export function updateSite(slug: string, changes: SiteChanges): DemoSite | undefined {
  return transact((db) => {
    const site = lookupSiteBySlug(db, slug);
    if (!site) return;
    const updated = { ...site, ...changes, updatedAt: changes.updatedAt ?? new Date().toISOString() };
    const photoId = uploadedPhotoId(updated.heroImage);
    if (updated.published && (!isEstablishmentPhoto(updated) || (
      photoId && !db.prepare("SELECT 1 FROM establishment_photos WHERE id = ? AND site_slug = ?").get(photoId, slug)
    ))) throw new Error(missingPhotoMessage);
    return writeSiteUpdate(db, updated);
  });
}

export function requestSiteActivation(slug: string): DemoSite | undefined {
  return transact((db) => {
    const site = lookupSiteBySlug(db, slug);
    if (!site?.published) return;
    if (site.activationRequestedAt) return site;
    const now = new Date().toISOString();
    return writeSiteUpdate(db, { ...site, activationRequestedAt: now, updatedAt: now });
  });
}
