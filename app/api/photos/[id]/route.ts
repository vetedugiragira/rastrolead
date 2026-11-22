import type { NextRequest } from "next/server";
import { getAccessConfiguration, hasValidSession, SESSION_COOKIE } from "@/lib/access";
import { photoRoute, uploadedPhotoId } from "@/lib/establishment-photo";
import { getEstablishmentPhoto } from "@/lib/store";

export const runtime = "nodejs";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = uploadedPhotoId(photoRoute + id) && getEstablishmentPhoto(id);
  if (!photo) return new Response(null, { status: 404 });
  if (!photo.public) {
    const access = getAccessConfiguration();
    if (access.mode !== "demo" && (access.mode !== "protected" || !hasValidSession(
      request.cookies.get(SESSION_COOKIE)?.value, access.signingKey,
    ))) return new Response(null, { status: 404 });
  }
  return new Response(Uint8Array.from(photo.bytes), {
    headers: { "Content-Type": photo.mime, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
