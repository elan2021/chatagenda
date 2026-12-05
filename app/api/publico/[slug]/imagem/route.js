import { findEstablishmentBySlug } from "../../../../../lib/establishments";
import { getPublicCoverPhoto, getPublicProfilePhoto } from "../../../../../lib/public-profile";
import { getServiceCover } from "../../../../../lib/services";

export async function GET(request, { params }) {
  const { slug } = await params;
  const establishment = await findEstablishmentBySlug(slug);
  if (!establishment) return new Response(null, { status: 404 });
  const cover = new URL(request.url).searchParams.get("tipo") === "capa";
  const image = cover
    ? (await getPublicCoverPhoto(establishment.id)) ?? (await getServiceCover(establishment.id, true))
    : await getPublicProfilePhoto(establishment.id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(image.photo, {
    headers: { "Content-Type": image.photo_type, "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" },
  });
}
