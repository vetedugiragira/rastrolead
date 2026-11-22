import type { Lead } from './types';

const PAGESPEED_URL = 'https://pagespeedonline.googleapis.com/pagespeedonline/v5/runPagespeed';
const AUDIT_LIMIT = 8;
const CONCURRENCY = 4;
const TIME_BUDGET_MS = 8500;
const SCORE_THRESHOLD = 0.5;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_LIMIT = 256;

const measurements = new Map<string, { slow: boolean; expiresAt: number }>();

function eligibleWebsite(lead: Lead) {
  if (lead.digitalStatus !== 'active' || !lead.website || lead.website.length > 2048) return;
  const url = URL.parse(lead.website);
  if (!url || url.protocol !== 'https:' || url.username || url.password) return;
  url.hash = '';
  return url.href;
}

async function checkWebsite(website: string, key: string, signal: AbortSignal): Promise<boolean | undefined> {
  const query = new URLSearchParams({ url: website, strategy: 'MOBILE', category: 'PERFORMANCE' });
  try {
    const response = await fetch(`${PAGESPEED_URL}?${query}`, {
      headers: { 'X-Goog-Api-Key': key },
      cache: 'no-store',
      redirect: 'error',
      signal,
    });
    if (!response.ok) return;
    const { lighthouseResult } = await response.json() as {
      lighthouseResult?: { runtimeError?: object; categories?: { performance?: { score?: number | null } } };
    };
    const score = lighthouseResult?.categories?.performance?.score;
    if (lighthouseResult?.runtimeError || typeof score !== 'number' || score < 0 || score > 1) return;

    const slow = score < SCORE_THRESHOLD;
    if (measurements.size >= CACHE_LIMIT) {
      const oldest = measurements.keys().next().value;
      if (oldest !== undefined) measurements.delete(oldest);
    }
    measurements.set(website, { slow, expiresAt: Date.now() + CACHE_TTL_MS });
    return slow;
  } catch {
    return undefined;
  }
}

export function createPageSpeedReview() {
  const key = process.env.GOOGLE_PAGESPEED_API_KEY?.trim();
  if (!key) return;

  const reviewed = new Map<string, boolean | undefined>();
  let deadline: AbortSignal | undefined;

  return async function review(leadBatch: Lead[]): Promise<Lead[]> {
    const websites = leadBatch.map(eligibleWebsite);
    const scheduled: string[] = [];
    for (const website of websites) {
      if (reviewed.size >= AUDIT_LIMIT || deadline?.aborted) break;
      if (!website || reviewed.has(website)) continue;
      const cached = measurements.get(website);
      if (cached && cached.expiresAt <= Date.now()) measurements.delete(website);
      reviewed.set(website, measurements.get(website)?.slow);
      if (reviewed.get(website) === undefined) scheduled.push(website);
    }

    for (let start = 0; start < scheduled.length; start += CONCURRENCY) {
      deadline ??= AbortSignal.timeout(TIME_BUDGET_MS);
      const signal = deadline;
      if (signal.aborted) break;
      await Promise.all(scheduled.slice(start, start + CONCURRENCY).map(async (website) => {
        reviewed.set(website, await checkWebsite(website, key, signal));
      }));
    }

    return leadBatch.map((lead, index) => {
      const website = websites[index];
      return website && reviewed.get(website) === true
        ? { ...lead, digitalStatus: 'outdated', digitalIssue: 'slow' }
        : lead;
    });
  };
}
