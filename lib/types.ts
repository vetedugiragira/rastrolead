export type DigitalStatus = "no-site" | "social" | "outdated" | "active";
export type Stage = "found" | "generated" | "sent" | "negotiating" | "closed";
export type LeadSource = "demo" | "google";

export interface Lead {
  id: string;
  name: string;
  category: string;
  address: string;
  city: string;
  phone?: string;
  whatsapp?: string;
  rating?: number;
  reviewCount?: number;
  website?: string;
  digitalStatus: DigitalStatus;
  digitalIssue?: "http" | "slow";
  stage: Stage;
  source: LeadSource | "manual";
  siteSlug?: string;
  hours?: string[];
  photos?: { url: string; attribution?: string; attributionUrl?: string }[];
  reviews?: { author: string; rating: number; text: string; url?: string }[];
  mapsUrl?: string;
  createdAt?: string;
}

export interface LeadSearch {
  niche: string;
  location: string;
  radius: number;
  status: DigitalStatus | "all";
  minRating?: number;
}

export type SiteTheme = "food" | "retail" | "industry" | "lifestyle" | "general";

export interface DemoSite {
  slug: string;
  leadId: string;
  lead: Lead;
  theme: SiteTheme;
  primaryColor: string;
  accentColor: string;
  heroImage: string;
  headline: string;
  subheadline: string;
  about: string;
  highlights: { title: string; description: string }[];
  cta: string;
  published: boolean;
  activationRequestedAt?: string;
  updatedAt: string;
}
