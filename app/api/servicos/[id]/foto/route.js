import { getCurrentEstablishment } from "../../../../../lib/current-establishment";
import { findServicePhoto } from "../../../../../lib/services";

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,14}$/.test(id)) return new Response(null, { status: 404 });

  const { establishment } = await getCurrentEstablishment();
  const service = establishment ? await findServicePhoto(establishment.id, Number(id)) : null;
  if (!service) return new Response(null, { status: 404 });

  return new Response(service.photo, {
    headers: {
      "Content-Type": service.photo_type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
