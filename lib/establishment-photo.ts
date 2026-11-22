import type { DemoSite } from "./types";

export const photoRoute = "/api/photos/";

export function uploadedPhotoId(url: string) {
  return /^\/api\/photos\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.exec(url)?.[1];
}

export function isEstablishmentPhoto(site: DemoSite, url = site.heroImage) {
  return Boolean(uploadedPhotoId(url) || (
    site.lead.source === "google" && site.lead.photos?.some((photo) => photo.url === url)
  ));
}

export const missingPhotoMessage = "Adicione uma foto do estabelecimento para publicar a prévia.";
