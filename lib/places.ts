import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { createPageSpeedReview } from './pagespeed';
import type { Lead, LeadSearch } from './types';

type Coordinate = { latitude: number; longitude: number };
type GoogleAttribution = { displayName?: string; uri?: string };
type GooglePhoto = { name: string; authorAttributions?: GoogleAttribution[] };
type GooglePlace = {
  id: string;
  displayName?: { text?: string };
  primaryTypeDisplayName?: { text?: string };
  formattedAddress?: string;
  addressComponents?: { longText?: string; types?: string[] }[];
  postalAddress?: { locality?: string };
  location?: Coordinate;
  types?: string[];
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  rating?: number;
  userRatingCount?: number;
  websiteUri?: string;
  googleMapsUri?: string;
  businessStatus?: string;
  regularOpeningHours?: { weekdayDescriptions?: string[] };
  photos?: GooglePhoto[];
  reviews?: {
    authorAttribution?: GoogleAttribution;
    rating?: number;
    text?: { text?: string };
    originalText?: { text?: string };
    googleMapsUri?: string;
  }[];
};

const PLACES_API = 'https://places.googleapis.com/v1';
const EARTH_RADIUS_KM = 6371.0088;
const PHOTO_RESOURCE = /^places\/([a-z\d_-]+)\/photos\/[a-z\d_=-]+$/i;
const AREA_TYPES = new Set([
  'country', 'administrative_area_level_1', 'administrative_area_level_2',
  'locality', 'sublocality', 'sublocality_level_1', 'neighborhood',
  'postal_code', 'street_address', 'route', 'political', 'colloquial_area',
]);
const SOCIAL_DOMAINS = [
  'instagram.com', 'facebook.com', 'fb.com', 'fb.me', 'linktr.ee', 'l.instagram.com',
  'tiktok.com', 'wa.me', 'whatsapp.com', 'beacons.ai', 'bio.link', 'campsite.bio',
  'linkedin.com', 'x.com', 'twitter.com', 'youtube.com', 'threads.net',
];
const SUMMARY_FIELDS = [
  'id', 'displayName', 'primaryTypeDisplayName', 'formattedAddress', 'addressComponents',
  'postalAddress', 'location', 'nationalPhoneNumber', 'internationalPhoneNumber', 'rating',
  'userRatingCount', 'websiteUri', 'googleMapsUri', 'businessStatus',
];

export class GooglePlacesError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.name = 'GooglePlacesError';
    this.status = status;
  }
}

function apiKey() {
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) throw new GooglePlacesError('Configure a chave do Google Places para fazer buscas reais.', 503);
  return key;
}

async function placesRequest<T>(path: string, fieldMask?: string, body?: object): Promise<T> {
  const key = apiKey();
  const headers: Record<string, string> = { 'X-Goog-Api-Key': key };
  if (fieldMask) headers['X-Goog-FieldMask'] = fieldMask;
  if (body) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${PLACES_API}${path}`, {
      method: body ? 'POST' : 'GET',
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(9000),
      redirect: 'error',
    });
  } catch {
    throw new GooglePlacesError('O Google Places está indisponível. Tente novamente em instantes.');
  }

  if (response.status === 403) {
    throw new GooglePlacesError('Verifique se a chave autoriza a API Places (New) e se o faturamento está ativo.');
  }
  if (response.status === 429) {
    throw new GooglePlacesError('A cota do Google Places foi atingida. Tente novamente em instantes.', 429);
  }
  if (!response.ok) {
    throw new GooglePlacesError('O Google Places não conseguiu retornar os dados solicitados.', response.status === 404 ? 404 : 502);
  }
  return response.json() as Promise<T>;
}

async function geocodeLocation(location: string): Promise<Coordinate | undefined> {
  const params = new URLSearchParams({
    address: location,
    components: 'country:BR',
    language: 'pt-BR',
    key: process.env.GOOGLE_GEOCODING_API_KEY?.trim() || apiKey(),
  });
  try {
    const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
      redirect: 'error',
    });
    if (!response.ok) return;
    const data = await response.json() as {
      status: string;
      results?: { geometry?: { location?: { lat: number; lng: number } } }[];
    };
    const coordinates = data.results?.[0]?.geometry?.location;
    if (data.status === 'OK' && coordinates) {
      return { latitude: coordinates.lat, longitude: coordinates.lng };
    }
  } catch {
    return;
  }
}

async function findCenter(location: string): Promise<Coordinate> {
  const coordinates = await geocodeLocation(location);
  if (coordinates) return coordinates;

  const data = await placesRequest<{ places?: GooglePlace[] }>(
    '/places:searchText', 'places.location,places.types',
    { textQuery: `${location}, Brasil`, languageCode: 'pt-BR', regionCode: 'BR', pageSize: 5 },
  );
  const area = data.places?.find((place) => place.location && place.types?.some((type) => AREA_TYPES.has(type)));
  if (area?.location) return area.location;

  throw new GooglePlacesError('Localização não encontrada. Informe a cidade, o estado ou o CEP completo.', 422);
}

function radians(degrees: number) {
  return degrees * Math.PI / 180;
}

function kilometersBetween(a: Coordinate, b: Coordinate) {
  const latitudeDifference = radians(b.latitude - a.latitude);
  const longitudeDifference = radians(b.longitude - a.longitude);
  const distance = Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(longitudeDifference / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(distance)));
}

function radiusBounds(center: Coordinate, radius: number) {
  const latitudeOffset = radius / EARTH_RADIUS_KM * 180 / Math.PI;
  const longitudeOffset = Math.asin(Math.min(1, Math.sin(radius / EARTH_RADIUS_KM) / Math.cos(radians(center.latitude)))) * 180 / Math.PI;
  const wrapLongitude = (value: number) => ((value + 540) % 360) - 180;
  return {
    low: { latitude: Math.max(-90, center.latitude - latitudeOffset), longitude: wrapLongitude(center.longitude - longitudeOffset) },
    high: { latitude: Math.min(90, center.latitude + latitudeOffset), longitude: wrapLongitude(center.longitude + longitudeOffset) },
  };
}

function keepWebUrl(value?: string) {
  if (!value) return;
  try {
    const url = new URL(value);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url;
  } catch {
    return;
  }
}

export function classifyWebsite(website?: string): Lead['digitalStatus'] {
  const url = keepWebUrl(website);
  if (!url) return 'no-site';
  const domain = url.hostname.toLowerCase().replace(/\.$/, '');
  if (SOCIAL_DOMAINS.some((social) => domain === social || domain.endsWith(`.${social}`))) return 'social';
  return url.protocol === 'http:' ? 'outdated' : 'active';
}

function mapPlace(place: GooglePlace, location: string, category: string): Lead {
  const city = place.addressComponents?.find((component) => component.types?.includes('locality'))?.longText
    || place.postalAddress?.locality
    || place.addressComponents?.find((component) => component.types?.includes('administrative_area_level_2'))?.longText
    || location;
  const website = keepWebUrl(place.websiteUri)?.href;
  const digitalStatus = classifyWebsite(website);
  return {
    id: place.id,
    name: place.displayName?.text || 'Empresa local',
    category: place.primaryTypeDisplayName?.text || category,
    address: place.formattedAddress || city,
    city,
    phone: place.internationalPhoneNumber || place.nationalPhoneNumber,
    rating: place.rating,
    reviewCount: place.userRatingCount,
    website,
    digitalStatus,
    digitalIssue: digitalStatus === 'outdated' ? 'http' : undefined,
    stage: 'found',
    source: 'google',
    mapsUrl: keepWebUrl(place.googleMapsUri)?.href,
  };
}

export async function searchGoogleLeads(search: LeadSearch): Promise<Lead[]> {
  apiKey();
  const center = await findCenter(search.location);
  const niche = search.niche && !/^tod[oa]s(?: os segmentos)?$/i.test(search.niche)
    ? search.niche
    : 'Estabelecimentos comerciais';
  const mask = [...SUMMARY_FIELDS.map((field) => `places.${field}`), 'nextPageToken'].join(',');
  const leads: Lead[] = [];
  const seen = new Set<string>();
  const reviewSpeed = search.status === 'no-site' || search.status === 'social' ? undefined : createPageSpeedReview();
  let pageToken: string | undefined;

  for (let page = 0; page < 3; page++) {
    const data = await placesRequest<{ places?: GooglePlace[]; nextPageToken?: string }>(
      '/places:searchText', mask, {
        textQuery: niche,
        languageCode: 'pt-BR',
        regionCode: 'BR',
        pageSize: 20,
        pageToken,
        locationRestriction: { rectangle: radiusBounds(center, search.radius) },
      },
    );
    const candidates: Lead[] = [];
    for (const place of data.places ?? []) {
      if (!place.id || seen.has(place.id) || !place.displayName?.text || !place.location || place.businessStatus === 'CLOSED_PERMANENTLY') continue;
      if (kilometersBetween(center, place.location) > search.radius) continue;
      if (search.minRating !== undefined && (place.rating ?? 0) < search.minRating) continue;
      seen.add(place.id);
      candidates.push(mapPlace(place, search.location, niche));
    }
    const qualified = reviewSpeed ? await reviewSpeed(candidates) : candidates;
    leads.push(...qualified.filter((lead) => search.status === 'all' || search.status === lead.digitalStatus));
    pageToken = data.nextPageToken;
    if (!pageToken || leads.length >= 20) break;
  }

  return leads.slice(0, 20);
}

function signPhoto(placeId: string, index: string, attribution: string) {
  return createHmac('sha256', apiKey()).update(`place-photo:${placeId}:${index}:${attribution}`).digest('hex');
}

function photoAttribution(photo: GooglePhoto) {
  const credits = (photo.authorAttributions ?? []).map((credit) => `${credit.displayName ?? ''}\t${credit.uri ?? ''}`);
  return createHash('sha256').update(credits.sort().join('\n')).digest('hex');
}

function mapPhotos(placeId: string, photos: GooglePhoto[]): NonNullable<Lead['photos']> {
  return photos.slice(0, 10).flatMap((photo, index) => {
    if (photo.name?.match(PHOTO_RESOURCE)?.[1] !== placeId) return [];
    const credits = photo.authorAttributions?.filter((credit) => credit.displayName);
    const attribution = photoAttribution(photo);
    const order = String(index);
    const params = new URLSearchParams({ place: placeId, order, attribution, signature: signPhoto(placeId, order, attribution) });
    return [{
      url: `/api/leads/photo?${params}`,
      attribution: credits?.map((credit) => credit.displayName).join(', ') || undefined,
      attributionUrl: credits?.length === 1 ? keepWebUrl(credits[0].uri)?.href : undefined,
    }];
  });
}

export async function hydrateGoogleLead(lead: Lead): Promise<Lead> {
  if (lead.source !== 'google' || !process.env.GOOGLE_PLACES_API_KEY?.trim()) return lead;
  if (!/^[a-z\d_-]+$/i.test(lead.id)) return lead;

  const fields = [...SUMMARY_FIELDS, 'regularOpeningHours', 'reviews', 'photos'].join(',');
  const place = await placesRequest<GooglePlace>(`/places/${encodeURIComponent(lead.id)}?languageCode=pt-BR&regionCode=BR`, fields);
  const details = mapPlace(place, lead.city, lead.category);
  const measuredSlow = lead.digitalIssue === 'slow' && details.digitalStatus === 'active' && details.website === keepWebUrl(lead.website)?.href;
  const reviews = (place.reviews ?? []).flatMap((review) => {
    const text = review.text?.text || review.originalText?.text;
    if (!text || typeof review.rating !== 'number') return [];
    return [{
      author: review.authorAttribution?.displayName || 'Usuário do Google',
      rating: review.rating,
      text,
      url: keepWebUrl(review.googleMapsUri || review.authorAttribution?.uri)?.href,
    }];
  });

  return {
    ...lead,
    name: place.displayName?.text || lead.name,
    category: details.category,
    address: place.formattedAddress || lead.address,
    city: details.city,
    phone: details.phone ?? lead.phone,
    rating: details.rating ?? lead.rating,
    reviewCount: details.reviewCount ?? lead.reviewCount,
    website: details.website,
    digitalStatus: measuredSlow ? 'outdated' : details.digitalStatus,
    digitalIssue: measuredSlow ? 'slow' : details.digitalIssue,
    mapsUrl: details.mapsUrl ?? lead.mapsUrl,
    hours: place.regularOpeningHours?.weekdayDescriptions ?? lead.hours,
    photos: place.photos?.length ? mapPhotos(lead.id, place.photos).slice(0, 4) : lead.photos,
    reviews: reviews.length ? reviews : lead.reviews,
  };
}

export async function resolveGooglePhoto(placeId: string, order: string, attribution: string, signature: string): Promise<URL | undefined> {
  if (!/^[a-z\d_-]{1,512}$/i.test(placeId) || !/^\d$/.test(order)) return;
  if (!/^[a-f\d]{64}$/i.test(attribution) || !/^[a-f\d]{64}$/i.test(signature)) return;
  if (!process.env.GOOGLE_PLACES_API_KEY?.trim()) return;
  if (!timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(signPhoto(placeId, order, attribution), 'hex'))) return;

  // Google photo resource names can expire. Resolve a current name when displaying the image.
  const place = await placesRequest<GooglePlace>(`/places/${encodeURIComponent(placeId)}`, 'photos');
  const matchingIndex = place.photos?.[Number(order)];
  const current = matchingIndex && photoAttribution(matchingIndex) === attribution
    ? matchingIndex
    : place.photos?.find((photo) => photoAttribution(photo) === attribution);
  if (!current || current.name?.match(PHOTO_RESOURCE)?.[1] !== placeId) return;

  const path = current.name.split('/').map(encodeURIComponent).join('/');
  const data = await placesRequest<{ photoUri?: string }>(`/${path}/media?maxWidthPx=1600&skipHttpRedirect=true`);
  const url = keepWebUrl(data.photoUri);
  if (url?.protocol === 'https:' && /(^|\.)googleusercontent\.com$/.test(url.hostname)) return url;
}
