import { photoRoute } from "@/lib/establishment-photo";
import { getSiteBySlug, saveEstablishmentPhoto } from "@/lib/store";

export const runtime = "nodejs";

const maxBytes = 4 * 1024 * 1024;

function imageType(bytes: Buffer) {
  if (bytes.length < 16) return;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "image/webp";
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getSiteBySlug(slug)) return Response.json({ error: "Site não encontrado." }, { status: 404 });
  if (Number(request.headers.get("content-length")) > maxBytes + 8192) {
    return Response.json({ error: "A foto pode ter até 4 MB." }, { status: 413 });
  }
  const form = await request.formData().catch(() => undefined);
  const photo = form?.get("photo");
  if (!(photo instanceof File) || photo.size === 0 || photo.size > maxBytes) {
    return Response.json({ error: "Envie uma foto de até 4 MB." }, { status: 400 });
  }
  const bytes = Buffer.from(await photo.arrayBuffer());
  const mime = imageType(bytes);
  if (!mime) return Response.json({ error: "Use uma foto JPG, PNG ou WebP." }, { status: 415 });
  return Response.json({ url: photoRoute + saveEstablishmentPhoto(slug, mime, bytes) }, { status: 201 });
}
