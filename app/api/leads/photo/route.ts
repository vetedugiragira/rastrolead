import { GooglePlacesError, resolveGooglePhoto } from '../../../../lib/places';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const place = params.get('place') ?? '';
  const order = params.get('order') ?? '';
  const attribution = params.get('attribution') ?? '';
  const signature = params.get('signature') ?? '';

  try {
    const photo = await resolveGooglePhoto(place, order, attribution, signature);
    if (!photo) return new Response(null, { status: 404 });
    return new Response(null, { status: 302, headers: { Location: photo.href, 'Cache-Control': 'no-store' } });
  } catch (error) {
    return new Response(null, { status: error instanceof GooglePlacesError ? error.status : 502 });
  }
}
